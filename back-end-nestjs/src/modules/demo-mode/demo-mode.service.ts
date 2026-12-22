import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { DemoModeAssessment } from './entities/demo-mode-assessment.entity';
import { DemoModeAnswer } from './entities/demo-mode-answer.entity';
import { SubmitDemoModeAssessmentDto } from './dto/submit-demo-mode-assessment.dto';
import { MetricsQueryDto } from './dto/metrics-query.dto';
import { ListAssessmentsQueryDto } from './dto/list-assessments-query.dto';
import { Question } from '../question/entities/question.entity';
import { ClassificationLevel } from '../classification-level/entities/classification-level.entity';
import {
  calculatePoints,
  normalizeOptions,
  normalizeValue,
  roundScore,
  stringifyValue,
} from '../../shared/utils/scoring';

// Resposta aberta nunca e armazenada: e o unico lugar onde o anonimato poderia ser perdido.
const FREE_TEXT_TYPES = ['text', 'textarea'];

type CountRow = { count: number };
type TrackRow = CountRow & {
  track_code: string;
  started: number;
  finished: number;
};

@Injectable()
export class DemoModeService {
  constructor(
    @InjectRepository(DemoModeAssessment)
    private readonly repo: Repository<DemoModeAssessment>,
    @InjectRepository(DemoModeAnswer)
    private readonly answersRepo: Repository<DemoModeAnswer>,
    @InjectRepository(Question)
    private readonly questionRepo: Repository<Question>,
    @InjectRepository(ClassificationLevel)
    private readonly levelRepo: Repository<ClassificationLevel>,
  ) {}

  async submit(dto: SubmitDemoModeAssessmentDto) {
    const assessment = await this.loadOrCreate(dto.visit_id);
    await this.storeAnswers(assessment, dto.answers ?? []);
    return this.updateProgress(assessment, dto);
  }

  private async loadOrCreate(visitId: string) {
    const found = await this.repo.findOne({ where: { visit_id: visitId } });
    if (found) return found;
    return this.repo.save(this.repo.create({ visit_id: visitId }));
  }

  private async storeAnswers(
    assessment: DemoModeAssessment,
    answers: SubmitDemoModeAssessmentDto['answers'],
  ) {
    if (!answers.length) return;

    const questions = await this.questionRepo.find({
      where: { id: In(answers.map((answer) => answer.question_id)) },
    });
    const byId = new Map(questions.map((question) => [question.id, question]));

    const rows = answers
      .map((input) => {
        const question = byId.get(input.question_id);
        if (!question) return null;
        if (FREE_TEXT_TYPES.includes((question.type || '').toLowerCase())) {
          return null;
        }

        const { parsedValue } = stringifyValue(
          normalizeValue(question, input.value),
        );
        if (!this.hasValue(parsedValue)) return null;

        return this.answersRepo.create({
          assessment,
          question_id: question.id,
          question_version: input.question_version ?? question.version ?? 1,
          value_parsed: parsedValue,
          points: calculatePoints(question, parsedValue),
        });
      })
      .filter((row): row is DemoModeAnswer => !!row);

    if (!rows.length) return;

    await this.answersRepo
      .createQueryBuilder()
      .delete()
      .where('assessment_id = :id', { id: assessment.id })
      .andWhere('question_id IN (:...ids)', {
        ids: rows.map((row) => row.question_id),
      })
      .execute();

    await this.answersRepo.save(rows);
  }

  private async updateProgress(
    assessment: DemoModeAssessment,
    dto: SubmitDemoModeAssessmentDto,
  ) {
    const finished = dto.finished === true;

    const stored = await this.summarizeAnswers(assessment.id);
    assessment.total_score = stored.total;
    assessment.track_code = dto.track_code ?? assessment.track_code ?? null;
    assessment.triage_level =
      dto.triage_level ?? assessment.triage_level ?? null;
    assessment.classification_profile_id =
      dto.classification_profile_id ??
      assessment.classification_profile_id ??
      null;
    assessment.completed_session_codes =
      dto.completed_session_codes ?? assessment.completed_session_codes ?? [];
    assessment.current_session_code = finished
      ? null
      : (dto.next_session_code ?? dto.session_code ?? null);

    if (finished) {
      assessment.status = 'FINISHED';
      assessment.finished_at = assessment.finished_at ?? new Date();
      assessment.final_level =
        dto.final_level ?? assessment.final_level ?? null;
      assessment.classification_levels_version =
        await this.resolveLevelsVersion(assessment.classification_profile_id);
    }

    const saved = await this.repo.save(assessment);
    return {
      visit_id: saved.visit_id,
      status: saved.status,
      total_score: Number(saved.total_score),
      sections_completed: (saved.completed_session_codes ?? []).length,
      // Respostas efetivamente gravadas: texto livre e questao inexistente nao entram.
      answers_stored: stored.count,
    };
  }

  private async summarizeAnswers(assessmentId: number) {
    const row = await this.answersRepo
      .createQueryBuilder('answer')
      .select('COALESCE(SUM(answer.points), 0)', 'total')
      .addSelect('COUNT(answer.id)', 'count')
      .where('answer.assessment_id = :id', { id: assessmentId })
      .getRawOne<{ total: string; count: string }>();
    return {
      total: roundScore(Number(row?.total ?? 0)),
      count: Number(row?.count ?? 0),
    };
  }

  private async resolveLevelsVersion(profileId: number | null) {
    const level = await this.levelRepo.findOne({
      where: profileId
        ? { classification_profile_id: profileId }
        : { classification_profile_id: IsNull() },
      order: { version: 'DESC' },
    });
    return level?.version ?? null;
  }

  /** Lista as visitas, sem as respostas. */
  async list(query: ListAssessmentsQueryDto = {}) {
    const { where, params } = this.buildFilter(query);

    const [{ count }] = await this.repo.query<{ count: number }[]>(
      `SELECT COUNT(*)::int AS count FROM demo_mode_assessments a ${where()}`,
      [...params],
    );

    const limit = query.limit ?? 25;
    const offset = query.offset ?? 0;
    const paged = [...params, limit, offset];

    const items = await this.repo.query<Record<string, unknown>[]>(
      `SELECT a.id, a.status, a.track_code, a.triage_level, a.final_level,
              a.total_score::float AS total_score,
              a.current_session_code,
              jsonb_array_length(a.completed_session_codes) AS sections_completed,
              a.completed_session_codes,
              (SELECT COUNT(*)::int FROM demo_mode_answers ans
                WHERE ans.assessment_id = a.id) AS answers_stored,
              a.date_created, a.finished_at
       FROM demo_mode_assessments a
       ${where()}
       ORDER BY a.date_created DESC
       LIMIT $${paged.length - 1} OFFSET $${paged.length}`,
      paged,
    );

    return { total: count, limit, offset, items };
  }

  /** Uma visita com todas as respostas que foram gravadas. */
  async findOne(id: number) {
    const [assessment] = await this.repo.query<Record<string, unknown>[]>(
      `SELECT a.id, a.status, a.track_code, a.triage_level, a.final_level,
              a.total_score::float AS total_score,
              a.classification_profile_id, a.classification_levels_version,
              a.current_session_code, a.completed_session_codes,
              a.date_created, a.finished_at
       FROM demo_mode_assessments a WHERE a.id = $1`,
      [id],
    );
    if (!assessment)
      throw new NotFoundException('demo_mode_assessment.not_found');

    const rows = await this.repo.query<Record<string, any>[]>(
      `SELECT q.id AS question_id, q.code, q.text, q.type, q.options,
              s.code AS session_code, s.name AS session_name,
              ans.value_parsed, ans.points::float AS points, ans.question_version
       FROM demo_mode_answers ans
       JOIN questions q ON q.id = ans.question_id
       LEFT JOIN sessions s ON s.id = q.session_id
       WHERE ans.assessment_id = $1
       ORDER BY s.priority, q.id`,
      [id],
    );

    const answers = rows.map(({ options, ...row }) => ({
      ...row,
      // Rotulo da alternativa escolhida, para a resposta ser legivel sem consultar a questao.
      value_label: this.optionLabel(options, row.value_parsed),
    }));

    return { ...assessment, answers };
  }

  private optionLabel(
    rawOptions: unknown,
    value: unknown,
  ): string | string[] | null {
    const parsed = normalizeOptions(rawOptions);
    if (!parsed.length) return null;
    const textOf = (candidate: unknown) => {
      const option = parsed.find(
        (item: any) => String(item?.value) === String(candidate),
      );
      return (option?.text as string) ?? String(candidate);
    };
    return Array.isArray(value) ? value.map(textOf) : textOf(value);
  }

  /** Filtros opcionais das metricas, sempre parametrizados. */
  private buildFilter(query: MetricsQueryDto) {
    const clauses: string[] = [];
    const params: unknown[] = [];

    if (query.from) {
      params.push(query.from);
      clauses.push(`a.date_created >= $${params.length}::timestamp`);
    }
    if (query.to) {
      params.push(query.to);
      // Data sem hora (YYYY-MM-DD) cobre o dia inteiro.
      clauses.push(
        query.to.length === 10
          ? `a.date_created < $${params.length}::timestamp + interval '1 day'`
          : `a.date_created <= $${params.length}::timestamp`,
      );
    }
    if (query.track_code) {
      params.push(query.track_code);
      clauses.push(`a.track_code = $${params.length}`);
    }
    if (query.status) {
      params.push(query.status.toUpperCase());
      clauses.push(`a.status = $${params.length}`);
    }

    const where = (extra: string[] = []) => {
      const all = [...clauses, ...extra];
      return all.length ? `WHERE ${all.join(' AND ')}` : '';
    };

    return { where, params };
  }

  async metrics(query: MetricsQueryDto = {}) {
    const { where, params } = this.buildFilter(query);

    const [overview] = await this.repo.query<Record<string, number>[]>(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE a.status = 'FINISHED')::int AS finished,
              COUNT(*) FILTER (WHERE a.status = 'IN_PROGRESS')::int AS abandoned,
              ROUND(AVG(a.total_score), 2)::float AS average_score,
              ROUND(AVG(jsonb_array_length(a.completed_session_codes)), 2)::float
                AS average_sections_completed,
              ROUND(AVG(EXTRACT(EPOCH FROM (a.finished_at - a.date_created)) / 60)
                FILTER (WHERE a.finished_at IS NOT NULL), 1)::float AS average_minutes
       FROM demo_mode_assessments a
       ${where()}`,
      params,
    );

    const dropOff = await this.repo.query<CountRow[]>(
      `SELECT COALESCE(a.current_session_code, '(sem secao)') AS session_code,
              COUNT(*)::int AS count
       FROM demo_mode_assessments a
       ${where(["a.status = 'IN_PROGRESS'"])}
       GROUP BY 1
       ORDER BY 2 DESC`,
      params,
    );

    const byTrack = await this.repo.query<TrackRow[]>(
      `SELECT COALESCE(a.track_code, '(sem trilha)') AS track_code,
              COUNT(*)::int AS started,
              COUNT(*) FILTER (WHERE a.status = 'FINISHED')::int AS finished
       FROM demo_mode_assessments a
       ${where()}
       GROUP BY 1
       ORDER BY 2 DESC`,
      params,
    );

    const byTriageLevel = await this.repo.query<CountRow[]>(
      `SELECT COALESCE(a.triage_level, '(sem triagem)') AS triage_level,
              COUNT(*)::int AS count
       FROM demo_mode_assessments a
       ${where()}
       GROUP BY 1
       ORDER BY 2 DESC`,
      params,
    );

    const byFinalLevel = await this.repo.query<CountRow[]>(
      `SELECT COALESCE(a.final_level, '(nao concluido)') AS final_level,
              COUNT(*)::int AS count
       FROM demo_mode_assessments a
       ${where()}
       GROUP BY 1
       ORDER BY 2 DESC`,
      params,
    );

    const total = Number(overview?.total ?? 0);
    const finished = Number(overview?.finished ?? 0);

    return {
      filters: {
        from: query.from ?? null,
        to: query.to ?? null,
        track_code: query.track_code ?? null,
        status: query.status ?? null,
      },
      overview: {
        ...overview,
        completion_rate: total ? Number((finished / total).toFixed(4)) : 0,
      },
      drop_off: dropOff,
      by_track: byTrack.map((row) => ({
        ...row,
        completion_rate: row.started
          ? Number((row.finished / row.started).toFixed(4))
          : 0,
      })),
      by_triage_level: byTriageLevel,
      by_final_level: byFinalLevel,
    };
  }

  async answerDistribution(query: MetricsQueryDto = {}) {
    const { where, params } = this.buildFilter(query);

    return await this.repo.query<Record<string, unknown>[]>(
      `SELECT q.id AS question_id, q.code, q.type, ans.value_parsed,
              COUNT(*)::int AS count
       FROM demo_mode_answers ans
       JOIN demo_mode_assessments a ON a.id = ans.assessment_id
       JOIN questions q ON q.id = ans.question_id
       ${where()}
       GROUP BY q.id, q.code, q.type, ans.value_parsed
       ORDER BY q.id, count DESC`,
      params,
    );
  }

  private hasValue(value: any) {
    if (value === null || typeof value === 'undefined') return false;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'string') return value.trim().length > 0;
    return true;
  }
}
