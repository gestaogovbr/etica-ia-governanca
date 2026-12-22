/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-return */
import {
  normalizeShareIdentifier,
  userShareIdentifiers,
} from '../../shared/utils/share-identifier';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Repository } from 'typeorm';
import { Response } from './entities/response.entity';
import { ResponseAnswer } from './entities/response-answer.entity';
import { CreateResponseDto } from './dto/create-response.dto';
import { Project } from '../project/entities/project.entity';
import { Question } from '../question/entities/question.entity';
import {
  ScoringQuestion,
  calculatePoints,
  normalizeValue,
  roundScore,
  stringifyValue,
} from '../../shared/utils/scoring';
import { QuestionVersion } from '../question/entities/question-version.entity';

@Injectable()
export class ResponseService {
  /**
   * Questões da Classificação de Risco que espelham os campos de cadastro do
   * projeto. Ao salvar respostas para elas, o projeto é atualizado junto —
   * a resposta em si continua gravada em response_answers, preservando o
   * histórico de cada preenchimento.
   */
  private static readonly PROJECT_FIELD_BY_QUESTION_CODE: Record<
    string,
    'name' | 'responsible' | 'description'
  > = {
    PT_Q1_NOME_PROJETO: 'name',
    PT_Q2_ORGAO: 'responsible',
    PT_Q3_FINALIDADE: 'description',
  };

  constructor(
    @InjectRepository(Response) private repo: Repository<Response>,
    @InjectRepository(ResponseAnswer)
    private answersRepo: Repository<ResponseAnswer>,
    @InjectRepository(Project) private projectRepo: Repository<Project>,
    @InjectRepository(Question) private questionRepo: Repository<Question>,
    @InjectRepository(QuestionVersion)
    private questionVersionRepo: Repository<QuestionVersion>,
  ) {}

  async create(dto: CreateResponseDto, user: any) {
    // answers vazio e valido: cria o rascunho antes da primeira resposta (ex.: para
    // registrar uma anotacao) ou, com response_id, o ator apenas avanca/salva uma secao
    // que nao tem questoes para ele, sem apagar o que ja foi respondido por outros atores.
    const sanitizedAnswers =
      dto.answers?.filter((answer) => this.hasValue(answer?.value)) ?? [];

    const project = await this.findAccessibleProject(dto.project_id, user);
    if (!project) {
      throw new NotFoundException('project.not_found');
    }

    const questionIds = sanitizedAnswers.map((item) => item.question_id);
    const questions = await this.questionRepo.find({
      where: { id: In(questionIds) },
      relations: ['session'],
    });
    const questionMap = new Map(questions.map((q) => [q.id, q]));

    // Rascunho retomado pode exibir uma questao numa versao anterior a atual: a resposta e
    // normalizada e pontuada pelo retrato dessa versao e fica marcada com ela.
    const snapshots = await this.loadQuestionSnapshots(
      sanitizedAnswers
        .map((input) => {
          const question = questionMap.get(input.question_id);
          const requested = this.requestedVersion(input.question_version);
          if (!question || !requested || requested >= (question.version ?? 1)) {
            return null;
          }
          return { questionId: question.id, version: requested };
        })
        .filter((item): item is { questionId: number; version: number } => !!item),
    );

    const builtAnswers = sanitizedAnswers.map((input) => {
      const question = questionMap.get(input.question_id);
      if (!question) {
        throw new NotFoundException('question.not_found');
      }
      const currentVersion = question.version ?? 1;
      const requested = this.requestedVersion(input.question_version);
      const snapshot =
        requested && requested < currentVersion
          ? snapshots.get(`${question.id}:${requested}`)
          : undefined;
      const scoringSource: ScoringQuestion = snapshot ?? question;
      const normalized = normalizeValue(scoringSource, input.value);
      const { textValue, parsedValue } = stringifyValue(normalized);
      const points = calculatePoints(scoringSource, parsedValue);
      return this.answersRepo.create({
        question,
        value: textValue,
        value_parsed: parsedValue,
        points,
        question_version: snapshot ? snapshot.version : currentVersion,
      });
    });
    // Avaliacao nova: resposta de questao condicional cuja condicao nao esta satisfeita nao e
    // gravada. Num rascunho existente a conferencia usa todas as respostas gravadas (abaixo),
    // porque a questao que condiciona pode estar em outra secao.
    const skipped = new Set(dto.response_id ? [] : this.findInapplicableAnswers(builtAnswers));
    const answers = builtAnswers.filter((answer) => !skipped.has(answer));

    const total = answers.reduce(
      (sum, answer) => sum + Number(answer.points || 0),
      0,
    );

    const defaultSessionScores = this.buildSessionScores(answers);
    const mergedSessionScores = this.mergeSessionScores(
      defaultSessionScores,
      dto.session_scores,
    );

    if (dto.response_id) {
      const response = await this.repo.findOne({
        where: { id: dto.response_id },
        relations: ['project'],
      });
      if (!response) throw new NotFoundException('response.not_found');
      if (response.project.id !== project.id) {
        throw new BadRequestException('response.project_mismatch');
      }
      // Relatorio imutavel: respostas finalizadas nao aceitam mais alteracoes.
      if (response.status === 'FINISHED') {
        throw new BadRequestException('response.finished_readonly');
      }

      if (questionIds.length) {
        await this.answersRepo
          .createQueryBuilder()
          .delete()
          .where('response_id = :responseId', { responseId: response.id })
          .andWhere('question_id IN (:...ids)', { ids: questionIds })
          .execute();
      }

      const entities = answers.map((answer) =>
        this.answersRepo.create({
          ...answer,
          response,
        }),
      );
      if (entities.length) await this.answersRepo.save(entities);

      let allAnswers = await this.answersRepo.find({
        where: { response: { id: response.id } },
        relations: ['question', 'question.session'],
      });

      // Questao condicional que deixou de se aplicar (a questao que a condiciona mudou, nesta ou
      // em outra secao, por qualquer ator): a resposta dela sai do rascunho e da pontuacao.
      const inapplicable = this.findInapplicableAnswers(allAnswers);
      if (inapplicable.length) {
        await this.answersRepo.delete(inapplicable.map((answer) => answer.id));
        const removed = new Set(inapplicable);
        allAnswers = allAnswers.filter((answer) => !removed.has(answer));
      }

      // A base e recomputada a partir das respostas (so session_id/score); o level/meta
      // ja gravados (ex.: nivel da Classificacao de Risco) precisam ser preservados,
      // senao se perdem a cada secao enviada depois da triagem.
      const updatedSessionScores = this.mergeSessionScores(
        this.preserveSessionScoreDetails(
          this.buildSessionScores(allAnswers),
          response.session_scores,
        ),
        dto.session_scores,
      );

      response.session_scores = updatedSessionScores;
      response.total_score = roundScore(
        allAnswers.reduce((sum, answer) => sum + Number(answer.points || 0), 0),
      );
      response.status = dto.status || response.status || 'SUBMITTED';
      response.meta = {
        ...(response.meta ?? {}),
        ...(dto.meta ?? {}),
        answeredQuestions: allAnswers.length,
      };

      const saved = await this.repo.save(response);
      await this.updateProjectPreTriagemSummary(
        project.id,
        updatedSessionScores,
      );
      await this.syncProjectDetailsFromAnswers(project.id, answers);
      return saved;
    }

    const response = this.repo.create({
      project,
      status: dto.status || 'SUBMITTED',
      total_score: roundScore(total),
      meta: { ...(dto.meta ?? {}), answeredQuestions: answers.length },
      session_scores: mergedSessionScores,
      answers,
    });

    const saved = await this.repo.save(response);
    await this.updateProjectPreTriagemSummary(project.id, mergedSessionScores);
    await this.syncProjectDetailsFromAnswers(project.id, answers);
    return saved;
  }

  /**
   * Respostas de questoes condicionais cuja condicao nao esta satisfeita pelas demais respostas
   * (conditional_field = codigo da questao que condiciona; conditional_value = alternativa).
   * Repete ate estabilizar, porque ha cadeias (A condiciona B, que condiciona C). Mesma regra
   * do formulario (isQuestionApplicable), com as condicionais da versao atual da questao.
   */
  private findInapplicableAnswers(answers: ResponseAnswer[]): ResponseAnswer[] {
    const valueByCode = new Map<string, unknown>();
    answers.forEach((answer) => {
      const code = answer.question?.code;
      if (code) valueByCode.set(code, answer.value_parsed ?? answer.value);
    });
    const removed = new Set<ResponseAnswer>();
    let changed = true;
    while (changed) {
      changed = false;
      for (const answer of answers) {
        if (removed.has(answer)) continue;
        const field = answer.question?.conditional_field;
        const expected = answer.question?.conditional_value;
        if (!field || !expected) continue;
        const dependency = valueByCode.get(field);
        const satisfied = Array.isArray(dependency)
          ? dependency.map((item) => String(item)).includes(expected)
          : dependency !== null && dependency !== undefined && String(dependency) === expected;
        if (!satisfied) {
          removed.add(answer);
          valueByCode.delete(answer.question.code);
          changed = true;
        }
      }
    }
    return Array.from(removed);
  }

  private hasValue(value: any) {
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'string') return value.trim().length > 0;
    return value !== null && typeof value !== 'undefined';
  }

  findAll(filters?: { projectId?: number; status?: string }, user?: any) {
    const qb = this.repo
      .createQueryBuilder('response')
      .leftJoinAndSelect('response.project', 'project')
      .leftJoinAndSelect('response.result', 'result')
      .leftJoin('project.shares', 'share', 'share.active = :shareActive', {
          shareActive: true,
        })
      .where('project.active = :active', { active: true });

    if (filters?.projectId) {
      qb.andWhere('project.id = :projectId', { projectId: filters.projectId });
    }

    if (filters?.status) {
      qb.andWhere('response.status = :status', { status: filters.status });
    }

    this.applyUserProjectScope(qb, user);

    return qb
      .distinct(true)
      .orderBy('response.date_created', 'DESC')
      .getMany();
  }

  async findOne(id: number, user?: any) {
    const response = await this.repo.findOne({
      where: { id },
      relations: [
        'project',
        'project.shares',
        'answers',
        'answers.question',
        'answers.question.session',
        'result',
      ],
    });
    if (!response || response.project?.active === false) {
      throw new NotFoundException('response.not_found');
    }
    this.ensureProjectAccess(response.project, user);

    // Respostas dadas numa versao anterior da questao recebem o retrato dessa versao em
    // `question_snapshot`; `question` continua sendo a questao viva (o front chaveia por code).
    const answersList = response.answers ?? [];
    const snapshots = await this.loadQuestionSnapshots(
      answersList
        .filter(
          (answer) =>
            answer.question &&
            answer.question_version != null &&
            answer.question_version < (answer.question.version ?? 1),
        )
        .map((answer) => ({
          questionId: answer.question.id,
          version: answer.question_version as number,
        })),
    );
    const answers = answersList.map((answer) => {
      const pinned = answer.question_version;
      const live = answer.question?.version ?? 1;
      const snapshot =
        pinned != null && pinned < live
          ? snapshots.get(`${answer.question.id}:${pinned}`)
          : undefined;
      return {
        ...answer,
        question_snapshot: snapshot
          ? {
              version: snapshot.version,
              text: snapshot.text,
              type: snapshot.type,
              options: snapshot.options,
              weights: snapshot.weights,
              is_critical: snapshot.is_critical,
              conditional_field: snapshot.conditional_field,
              conditional_value: snapshot.conditional_value,
            }
          : null,
      };
    });

    return {
      ...response,
      project: this.withActiveShares(response.project),
      answers,
      current_session_code: response.meta?.current_session_code ?? null,
      session_history: this.buildSessionHistory(response.session_scores),
    };
  }

  /** Payloads expoem apenas os compartilhamentos ativos do projeto. */
  private withActiveShares<T extends { shares?: any[] }>(project: T | null | undefined) {
    if (!project) return project;
    return {
      ...project,
      shares: (project.shares ?? []).filter((share: any) => share?.active !== false),
    };
  }

  private requestedVersion(value: unknown): number | null {
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  /** Retratos em questions_versions, indexados por "questionId:version" (maior id vence). */
  async loadQuestionSnapshots(
    pairs: Array<{ questionId: number; version: number }>,
  ): Promise<Map<string, QuestionVersion>> {
    const map = new Map<string, QuestionVersion>();
    const ids = Array.from(new Set(pairs.map((pair) => pair.questionId)));
    if (!ids.length) return map;
    const wanted = new Set(pairs.map((pair) => `${pair.questionId}:${pair.version}`));
    const rows = await this.questionVersionRepo.find({
      where: { question: { id: In(ids) } },
      relations: ['question'],
      order: { id: 'DESC' },
    });
    for (const row of rows) {
      const key = `${row.question?.id}:${row.version}`;
      if (wanted.has(key) && !map.has(key)) map.set(key, row);
    }
    return map;
  }

  // Descarta um rascunho em andamento (usado pelo "Cancelar"/trocar de formulario do wizard).
  // answers e result caem por ON DELETE CASCADE; um resultado ja finalizado nao pode ser apagado.
  async remove(id: number, user?: any) {
    const response = await this.repo.findOne({
      where: { id },
      relations: ['project', 'project.shares'],
    });
    if (!response || response.project?.active === false) {
      throw new NotFoundException('response.not_found');
    }
    this.ensureProjectAccess(response.project, user);
    if (response.status === 'FINISHED') {
      throw new BadRequestException('response.cannot_delete_finished');
    }
    // Remove as respostas primeiro (nao depende do ON DELETE CASCADE do banco); um rascunho
    // em andamento nao tem result, entao apagar a response em seguida basta.
    await this.answersRepo
      .createQueryBuilder()
      .delete()
      .where('response_id = :id', { id })
      .execute();
    await this.repo.delete(id);
    return { success: true };
  }

  private async findAccessibleProject(projectId: number, user: any) {
    const qb = this.projectRepo
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.shares', 'share', 'share.active = :shareActive', {
        shareActive: true,
      })
      .where('project.id = :projectId', { projectId })
      .andWhere('project.active = :active', { active: true });

    this.applyUserProjectScope(qb, user);

    return qb.getOne();
  }

  private applyUserProjectScope(qb: any, user: any) {
    if (user?.admin === true) return;
    if (!user?.id) throw new ForbiddenException('project.forbidden');

    const shareIdentifiers = this.getUserShareIdentifiers(user);
    qb.andWhere(
      new Brackets((qbWhere) => {
        qbWhere.where('project.owner_id = :ownerId', { ownerId: user.id });
        if (shareIdentifiers.length) {
          qbWhere.orWhere('LOWER(share.social_number) IN (:...shareIdentifiers)', {
            shareIdentifiers,
          });
        }
      }),
    );
  }

  /** Leitura: dono, convidado ativo ou admin (usado tambem pelas anotacoes). */
  ensureProjectAccess(project: Project | null | undefined, user: any) {
    if (user?.admin === true) return;
    if (!project || !user?.id) throw new ForbiddenException('project.forbidden');
    if (String(project.owner_id) === String(user.id)) return;

    const shareIdentifiers = this.getUserShareIdentifiers(user);
    const hasShare = (project.shares ?? []).some(
      (share: any) =>
        share?.active !== false &&
        shareIdentifiers.includes(this.normalizeShareIdentifier(share?.social_number)),
    );
    if (!hasShare) throw new ForbiddenException('project.forbidden');
  }

  private getUserShareIdentifiers(user: any): string[] {
    return userShareIdentifiers(user);
  }

  private normalizeShareIdentifier(value?: string | null): string {
    return normalizeShareIdentifier(value);
  }

  private buildSessionScores(answers: ResponseAnswer[]) {
    const map = new Map<number, any>();
    answers.forEach((answer) => {
      const session = answer.question?.session;
      if (!session) return;
      const current = map.get(session.id) ?? {
        session_id: session.id,
        session_code: session.code,
        session_name: session.name,
        score: 0,
        level: null,
        meta: null,
      };
      current.score = roundScore(
        Number(current.score) + Number(answer.points || 0),
      );
      map.set(session.id, current);
    });
    return Array.from(map.values());
  }

  // Copia level/meta (e codigo/nome, se faltarem) das entradas ja gravadas para a
  // base recomputada; a pontuacao continua a recomputada.
  private preserveSessionScoreDetails(base: any[], stored?: any[] | null) {
    if (!Array.isArray(stored) || !stored.length) return base;
    const storedById = new Map<number, any>();
    stored.forEach((item) => {
      if (item?.session_id) storedById.set(Number(item.session_id), item);
    });
    const result = base.map((item) => {
      const prev = storedById.get(Number(item.session_id));
      if (!prev) return item;
      return {
        ...item,
        session_code: item.session_code ?? prev.session_code ?? null,
        session_name: item.session_name ?? prev.session_name ?? null,
        level: item.level ?? prev.level ?? null,
        meta: item.meta ?? prev.meta ?? null,
      };
    });
    const baseIds = new Set(base.map((item) => Number(item.session_id)));
    stored.forEach((item) => {
      if (item?.session_id && !baseIds.has(Number(item.session_id))) {
        result.push({ ...item });
      }
    });
    return result;
  }

  private mergeSessionScores(
    base: any[],
    incoming?: CreateResponseDto['session_scores'],
  ) {
    if (!incoming?.length) {
      return base;
    }

    const merged = new Map<number, any>();
    base.forEach((item) => merged.set(item.session_id, { ...item }));

    incoming.forEach((item) => {
      if (!item?.session_id) return;
      const existing = merged.get(item.session_id) ?? {
        session_id: item.session_id,
        session_code: null,
        session_name: null,
        score: 0,
        level: null,
        meta: null,
      };
      merged.set(item.session_id, {
        ...existing,
        session_id: item.session_id,
        session_code: item.session_code ?? existing.session_code,
        session_name: item.session_name ?? existing.session_name,
        score: roundScore(Number(item.score) || 0),
        level: item.level ?? existing.level,
        meta: item.meta ?? existing.meta,
      });
    });

    return Array.from(merged.values());
  }

  private async updateProjectPreTriagemSummary(
    projectId: number,
    sessionScores: any[],
  ) {
    if (!projectId || !Array.isArray(sessionScores)) return;
    const summary = sessionScores.find((item) => {
      const code = String(item?.session_code || '').toLowerCase();
      const name = String(item?.session_name || '').toLowerCase();
      return (
        item?.meta?.is_initial_form === true ||
        code === 'pretriagem' ||
        name.includes('triagem')
      );
    });
    if (!summary) return;

    const level =
      typeof summary.level === 'string' && summary.level.length
        ? summary.level
        : null;
    const numericScore =
      typeof summary.score === 'number'
        ? summary.score
        : summary.score != null
          ? Number(summary.score)
          : null;

    const patch: Partial<Project> = {};
    if (level !== null) patch.last_pretriagem_level = level;
    if (numericScore !== null && Number.isFinite(numericScore)) {
      patch.last_pretriagem_score = roundScore(numericScore);
    }

    if (Object.keys(patch).length) {
      await this.projectRepo.update(projectId, patch);
    }
  }

  /**
   * Reflete no projeto os valores respondidos nas questões espelhadas
   * (PROJECT_FIELD_BY_QUESTION_CODE). Somente os answers da chamada atual são
   * considerados: seções posteriores do questionário não tocam o projeto.
   * Valor vazio não zera o campo (name/responsible são NOT NULL) e os campos
   * varchar(150) são truncados; a resposta integral fica em response_answers.
   */
  private async syncProjectDetailsFromAnswers(
    projectId: number,
    answers: ResponseAnswer[],
  ) {
    if (!projectId || !Array.isArray(answers)) return;

    const patch: Partial<Project> = {};
    for (const answer of answers) {
      const field =
        ResponseService.PROJECT_FIELD_BY_QUESTION_CODE[
          answer?.question?.code ?? ''
        ];
      if (!field) continue;
      const text = typeof answer.value === 'string' ? answer.value.trim() : '';
      if (!text) continue;
      patch[field] = field === 'description' ? text : text.slice(0, 150);
    }

    if (Object.keys(patch).length) {
      await this.projectRepo.update(projectId, patch);
    }
  }

  private buildSessionHistory(sessionScores: any[]) {
    if (!Array.isArray(sessionScores)) return [];
    return sessionScores.map((item) => ({
      session_id: item?.session_id ?? null,
      session_code: item?.session_code ?? null,
      session_name: item?.session_name ?? null,
      score: item?.score ?? null,
      level: item?.level ?? null,
      completed: true,
      meta: item?.meta ?? null,
    }));
  }
}
