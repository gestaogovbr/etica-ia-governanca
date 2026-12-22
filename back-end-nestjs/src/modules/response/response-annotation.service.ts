/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  AnnotationLink,
  AnnotationMention,
  ResponseAnnotation,
} from './entities/response-annotation.entity';
import { Response } from './entities/response.entity';
import { ResponseAnswer } from './entities/response-answer.entity';
import { Question } from '../question/entities/question.entity';
import { Administrador } from '../auth/entities/administrador.entity';
import { ResponseService } from './response.service';
import {
  ANNOTATION_LINK_LABEL_MAX,
  ANNOTATION_LINKS_MAX,
  ANNOTATION_MENTIONS_MAX,
  ANNOTATION_TEXT_MAX,
  CreateAnnotationDto,
} from './dto/create-annotation.dto';
import { normalizeHttpsUrl } from '../../shared/utils/safe-url';
import {
  findProjectParticipants,
  isProjectParticipant,
} from '../project/project-participants';
import { NotificationService } from '../notification/notification.service';
import type { UserNotification } from '../notification/entities/user-notification.entity';

// Controle (menos \n e \t) e caracteres invisíveis ou de direção de texto; o ZWJ (U+200D)
// fica, porque compõe emojis.
// eslint-disable-next-line no-control-regex
const UNSAFE_TEXT_CHARS = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F​‌‎‏‪-‮⁦-⁩﻿]/g;

const cleanText = (value: unknown) =>
  String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(UNSAFE_TEXT_CHARS, '')
    .trim();

type QuestionSource = Pick<Question, 'code' | 'text' | 'type' | 'options'>;

@Injectable()
export class ResponseAnnotationService {
  constructor(
    @InjectRepository(ResponseAnnotation)
    private readonly repo: Repository<ResponseAnnotation>,
    @InjectRepository(Response)
    private readonly responseRepo: Repository<Response>,
    @InjectRepository(ResponseAnswer)
    private readonly answersRepo: Repository<ResponseAnswer>,
    @InjectRepository(Question)
    private readonly questionRepo: Repository<Question>,
    @InjectRepository(Administrador)
    private readonly adminRepo: Repository<Administrador>,
    private readonly responses: ResponseService,
    private readonly notifications: NotificationService,
  ) {}

  /** Leitura: dono, convidado ativo ou admin. Registrar/resolver: só participante. */
  async list(responseId: number, user: any) {
    const response = await this.loadReadableResponse(responseId, user);
    const rows = await this.repo.find({
      where: { response_id: response.id },
      order: { date_created: 'ASC', id: 'ASC' },
    });
    const participant = isProjectParticipant(response.project, user);
    return {
      can_add: participant,
      can_resolve: participant,
      items: await this.present(rows, response.id),
    };
  }

  async create(responseId: number, dto: CreateAnnotationDto, user: any) {
    const response = await this.loadReadableResponse(responseId, user);
    this.ensureParticipant(response, user);

    const question = await this.questionRepo.findOne({ where: { id: dto.question_id } });
    if (!question) throw new NotFoundException('question.not_found');
    const liveVersion = question.version ?? 1;
    if (!Number.isInteger(dto.question_version) || dto.question_version < 1 || dto.question_version > liveVersion) {
      throw new BadRequestException('annotation.invalid_version');
    }

    const text = cleanText(dto.text);
    if (text.length > ANNOTATION_TEXT_MAX) {
      throw new BadRequestException('annotation.text_too_long');
    }
    const links = this.normalizeLinks(dto.links);
    if (!text && !links.length) throw new BadRequestException('annotation.empty');

    // Resposta a uma resposta entra no mesmo thread (parent_id sempre aponta para a raiz).
    let parentId: number | null = null;
    let rootAuthorId: number | null = null;
    if (dto.parent_id !== undefined && dto.parent_id !== null) {
      const parent = await this.repo.findOne({
        where: { id: dto.parent_id, response_id: response.id },
      });
      if (!parent || parent.question_id !== question.id) {
        throw new BadRequestException('annotation.invalid_parent');
      }
      const root: ResponseAnnotation | null = parent.parent_id
        ? await this.repo.findOne({ where: { id: parent.parent_id, response_id: response.id } })
        : parent;
      if (!root || root.question_id !== question.id) {
        throw new BadRequestException('annotation.invalid_parent');
      }
      if (root.resolved_at) throw new ConflictException('annotation.thread_resolved');
      parentId = root.id;
      rootAuthorId = root.author_id;
    }

    const mentions = await this.resolveMentions(dto.mentions, text, response, user);

    // Anotação e notificações na mesma transação: citados recebem "citação"; o criador do
    // thread recebe "resposta" quando outra pessoa responde (uma só, se também foi citado).
    const saved = await this.repo.manager.transaction(async (manager) => {
      const annotationRepo = manager.getRepository(ResponseAnnotation);
      const row = await annotationRepo.save(
        annotationRepo.create({
          response_id: response.id,
          question_id: question.id,
          question_version: dto.question_version,
          parent_id: parentId,
          text,
          links,
          mentions,
          author_id: user.id,
          resolved_at: null,
          resolved_by: null,
        }),
      );
      const recipients = new Map<number, UserNotification['type']>();
      mentions.forEach((mention) => {
        if (String(mention.user_id) !== String(user.id)) recipients.set(mention.user_id, 'annotation_mention');
      });
      if (rootAuthorId && String(rootAuthorId) !== String(user.id) && !recipients.has(rootAuthorId)) {
        recipients.set(rootAuthorId, 'annotation_reply');
      }
      await this.notifications.record(
        Array.from(recipients.entries()).map(([recipient, type]) => ({
          recipient_user_id: recipient,
          type,
          project_id: response.project.id,
          response_id: response.id,
          annotation_id: row.id,
          actor_id: user.id,
        })),
        manager,
      );
      return row;
    });
    const [item] = await this.present([saved], response.id);
    return item;
  }

  /** Resolve o thread inteiro (só na raiz); não se desfaz. */
  async resolve(responseId: number, id: number, user: any) {
    const response = await this.loadReadableResponse(responseId, user);
    this.ensureParticipant(response, user);

    const annotation = await this.repo.findOne({ where: { id, response_id: response.id } });
    if (!annotation) throw new NotFoundException('annotation.not_found');
    if (annotation.parent_id) throw new BadRequestException('annotation.not_thread_root');

    // Condição no UPDATE: duas pessoas resolvendo ao mesmo tempo, só a primeira vale.
    const result = await this.repo
      .createQueryBuilder()
      .update(ResponseAnnotation)
      .set({ resolved_at: () => 'now()', resolved_by: user.id })
      .where('id = :id', { id: annotation.id })
      .andWhere('resolved_at IS NULL')
      .execute();
    if (!result.affected) throw new ConflictException('annotation.already_resolved');

    // O criador do thread é avisado quando outra pessoa o resolve.
    if (annotation.author_id && String(annotation.author_id) !== String(user.id)) {
      await this.notifications.record([
        {
          recipient_user_id: annotation.author_id,
          type: 'annotation_resolved',
          project_id: response.project.id,
          response_id: response.id,
          annotation_id: annotation.id,
          actor_id: user.id,
        },
      ]);
    }

    const updated = await this.repo.findOneOrFail({ where: { id: annotation.id } });
    const [item] = await this.present([updated], response.id);
    return item;
  }

  private async loadReadableResponse(responseId: number, user: any) {
    const response = await this.responseRepo.findOne({
      where: { id: responseId },
      relations: ['project', 'project.shares'],
    });
    if (!response || response.project?.active === false) {
      throw new NotFoundException('response.not_found');
    }
    this.responses.ensureProjectAccess(response.project, user);
    return response;
  }

  private ensureParticipant(response: Response, user: any) {
    if (!isProjectParticipant(response.project, user)) {
      throw new ForbiddenException('annotation.readonly');
    }
  }

  private normalizeLinks(input: CreateAnnotationDto['links']): AnnotationLink[] {
    if (!Array.isArray(input)) return [];
    if (input.length > ANNOTATION_LINKS_MAX) {
      throw new BadRequestException('annotation.too_many_links');
    }
    const links: AnnotationLink[] = [];
    for (const item of input) {
      const url = normalizeHttpsUrl(item?.url);
      if (!url) throw new BadRequestException('annotation.invalid_url');
      if (links.some((link) => link.url === url)) continue;
      const label = cleanText(item?.label).replace(/\s+/g, ' ').slice(0, ANNOTATION_LINK_LABEL_MAX);
      links.push({ label: label || null, url });
    }
    return links;
  }

  // Cada citado precisa participar do projeto, ser outra pessoa e estar como "@Nome" no texto.
  private async resolveMentions(
    ids: number[] | undefined,
    text: string,
    response: Response,
    user: any,
  ): Promise<AnnotationMention[]> {
    const unique = Array.from(new Set((ids ?? []).map((id) => Number(id))));
    if (!unique.length) return [];
    if (unique.length > ANNOTATION_MENTIONS_MAX) {
      throw new BadRequestException('annotation.invalid_mention');
    }
    const participants = await findProjectParticipants(this.adminRepo, response.project);
    return unique.map((id) => {
      const participant = participants.find((item) => item.user_id === id);
      if (!participant || String(id) === String(user.id) || !text.includes(`@${participant.name}`)) {
        throw new BadRequestException('annotation.invalid_mention');
      }
      return { user_id: participant.user_id, name: participant.name };
    });
  }

  /** Itens com os dados de exibição: questão na versão registrada, resposta dada e autoria. */
  private async present(rows: ResponseAnnotation[], responseId: number) {
    if (!rows.length) return [];
    const questionIds = Array.from(new Set(rows.map((row) => row.question_id)));
    const questions = await this.questionRepo.find({
      where: { id: In(questionIds) },
      relations: ['session'],
    });
    const questionMap = new Map(questions.map((question) => [question.id, question]));
    const answers = await this.answersRepo.find({
      where: { response: { id: responseId }, question: { id: In(questionIds) } },
    });
    const answerMap = new Map(answers.map((answer) => [answer.question?.id, answer]));

    const isOld = (questionId: number, version: number | null | undefined) => {
      const question = questionMap.get(questionId);
      return !!question && version != null && version < (question.version ?? 1);
    };
    const snapshots = await this.responses.loadQuestionSnapshots([
      ...rows
        .filter((row) => isOld(row.question_id, row.question_version))
        .map((row) => ({ questionId: row.question_id, version: row.question_version })),
      ...answers
        .filter((answer) => answer.question && isOld(answer.question.id, answer.question_version))
        .map((answer) => ({ questionId: answer.question.id, version: answer.question_version as number })),
    ]);
    const sourceFor = (questionId: number, version: number | null | undefined): QuestionSource | null => {
      const question = questionMap.get(questionId);
      if (!question) return null;
      if (!isOld(questionId, version)) return question;
      return snapshots.get(`${questionId}:${version}`) ?? question;
    };

    const userIds = Array.from(
      new Set(rows.flatMap((row) => [row.author_id, row.resolved_by]).filter((id): id is number => !!id)),
    );
    const accounts = userIds.length
      ? await this.adminRepo.find({ where: { id: In(userIds) }, select: ['id', 'name'] })
      : [];
    const nameOf = new Map(accounts.map((account) => [account.id, account.name]));

    const answerTextsCache = new Map<number, string[]>();
    const answerTexts = (questionId: number) => {
      if (!answerTextsCache.has(questionId)) {
        const answer = answerMap.get(questionId);
        answerTextsCache.set(
          questionId,
          answer ? this.describeAnswer(answer, sourceFor(questionId, answer.question_version)) : [],
        );
      }
      return answerTextsCache.get(questionId) as string[];
    };

    return rows.map((row) => {
      const source = sourceFor(row.question_id, row.question_version);
      return {
        id: row.id,
        parent_id: row.parent_id,
        question_id: row.question_id,
        question_code: source?.code ?? null,
        question_version: row.question_version,
        question_text: source?.text ?? null,
        session_name: questionMap.get(row.question_id)?.session?.name ?? null,
        answer_texts: answerTexts(row.question_id),
        text: row.text,
        links: row.links ?? [],
        mentions: row.mentions ?? [],
        author: { id: row.author_id, name: (row.author_id && nameOf.get(row.author_id)) || null },
        date_created: row.date_created,
        resolved:
          !row.parent_id && row.resolved_at
            ? {
                date: row.resolved_at,
                by: { id: row.resolved_by, name: (row.resolved_by && nameOf.get(row.resolved_by)) || null },
              }
            : null,
      };
    });
  }

  // Texto das alternativas escolhidas (na versão da resposta) ou o texto livre respondido.
  private describeAnswer(answer: ResponseAnswer, source: QuestionSource | null): string[] {
    const parsed = answer.value_parsed;
    const values: unknown[] = Array.isArray(parsed)
      ? parsed
      : parsed !== null && parsed !== undefined
        ? [parsed]
        : answer.value
          ? [answer.value]
          : [];
    const options = this.parseOptions(source?.options);
    return values
      .map((value) => {
        const option = options.find((opt: any) => String(opt?.value) === String(value));
        return String(option?.text ?? value ?? '').trim();
      })
      .filter((value) => !!value);
  }

  private parseOptions(raw: unknown): any[] {
    if (Array.isArray(raw)) return raw;
    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  }
}
