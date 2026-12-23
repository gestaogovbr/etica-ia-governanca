import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Question } from './entities/question.entity';
import { QuestionVersion } from './entities/question-version.entity';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { isBlankUrl, normalizeHttpsUrl } from '../../shared/utils/safe-url';

@Injectable()
export class QuestionService {
  constructor(
    @InjectRepository(Question) private repo: Repository<Question>,
    @InjectRepository(QuestionVersion)
    private versionRepo: Repository<QuestionVersion>,
  ) {}

  // create
  create(dto: CreateQuestionDto) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const { session_id, ...rest } = this.withSafeOptionUrls(dto) as any;
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    const ent = this.repo.create({
      ...rest,
      version: 1,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      session: { id: session_id } as any,
    });
    return this.repo.save(ent);
  }

  /** Campos cuja alteracao gera uma nova versao (retrato da anterior em questions_versions). */
  private static readonly CONTENT_FIELDS = [
    'code',
    'text',
    'type',
    'weights',
    'options',
    'is_critical',
    'conditional_field',
    'conditional_value',
  ] as const;

  // update: versiona automaticamente quando ha mudanca de conteudo; ordem, atores,
  // ativacao e secao sao salvos no lugar.
  async update(id: number, input: UpdateQuestionDto) {
    const dto = this.withSafeOptionUrls(input);
    const exists = await this.repo.findOne({
      where: { id },
      relations: ['session'],
    });
    if (!exists) throw new NotFoundException('question.not_found');

    if (this.hasContentChange(exists, dto)) {
      return this.applyPatchWithSnapshot(exists, dto);
    }

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const { session_id, ...rest } = dto as any;
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const patch: any = { id, ...rest };
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment
    if (session_id) patch.session = { id: session_id };

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const saved = await this.repo.save(patch);
    return this.repo.findOne({
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      where: { id: saved.id },
      relations: ['session'],
    });
  }

  async updateWithVersioning(id: number, input: UpdateQuestionDto) {
    const dto = this.withSafeOptionUrls(input);
    const exists = await this.repo.findOne({
      where: { id },
      relations: ['session'],
    });
    if (!exists) throw new NotFoundException('question.not_found');

    return this.applyPatchWithSnapshot(exists, dto);
  }

  private hasContentChange(exists: Question, dto: UpdateQuestionDto): boolean {
    const incoming = dto as unknown as Record<string, unknown>;
    for (const field of QuestionService.CONTENT_FIELDS) {
      if (incoming[field] === undefined) continue;
      if (!this.sameContent(field, (exists as any)[field], incoming[field])) {
        return true;
      }
    }
    return false;
  }

  private sameContent(field: string, current: unknown, incoming: unknown) {
    if (field === 'weights') {
      // numeric(10,2) chega do banco como string ("1.00")
      return Number(current ?? 0) === Number(incoming ?? 0);
    }
    if (field === 'options') {
      // URL gravada antes da normalizacao nao conta como mudanca de conteudo.
      const comparable = (v: unknown) =>
        this.canonicalJson(this.mapOptionUrls(this.parseMaybeJson(v), false));
      return comparable(current) === comparable(incoming);
    }
    if (field === 'is_critical') return Boolean(current) === Boolean(incoming);
    if (field === 'conditional_field' || field === 'conditional_value') {
      const norm = (v: unknown) => (v == null ? '' : String(v).trim());
      return norm(current) === norm(incoming);
    }
    return String(current ?? '') === String(incoming ?? '');
  }

  // Material de apoio das alternativas (options[].resource.url): so https seguro,
  // gravado no formato normalizado. Mantem options como texto se chegou como texto.
  private withSafeOptionUrls<T extends { options?: any }>(dto: T): T {
    if (dto.options === undefined || dto.options === null) return dto;
    const parsed = this.parseMaybeJson(dto.options);
    if (!Array.isArray(parsed)) return dto;
    const options = this.mapOptionUrls(parsed, true);
    return {
      ...dto,
      options: typeof dto.options === 'string' ? JSON.stringify(options) : options,
    };
  }

  private mapOptionUrls(options: unknown, strict: boolean): unknown {
    if (!Array.isArray(options)) return options;
    return options.map((option: any) => {
      const rawUrl = option?.resource?.url;
      if (isBlankUrl(rawUrl)) return option;
      const url = normalizeHttpsUrl(rawUrl);
      if (!url) {
        if (strict) throw new BadRequestException('question.invalid_resource_url');
        return option;
      }
      return { ...option, resource: { ...option.resource, url } };
    });
  }

  private parseMaybeJson(value: unknown): unknown {
    if (typeof value !== 'string') return value;
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }

  // jsonb reordena chaves e o cliente pode enviar numeros como texto: compara de forma canonica.
  private canonicalJson(value: unknown): string {
    const normalize = (v: unknown): unknown => {
      if (Array.isArray(v)) return v.map(normalize);
      if (v && typeof v === 'object') {
        return Object.keys(v as Record<string, unknown>)
          .sort()
          .reduce<Record<string, unknown>>((acc, key) => {
            acc[key] = normalize((v as Record<string, unknown>)[key]);
            return acc;
          }, {});
      }
      if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) {
        return Number(v);
      }
      return v ?? null;
    };
    return JSON.stringify(normalize(value));
  }

  private applyPatchWithSnapshot(exists: Question, dto: UpdateQuestionDto) {
    const id = exists.id;
    return this.repo.manager.transaction(async (manager) => {
      const versionRepo = manager.getRepository(QuestionVersion);
      const questionRepo = manager.getRepository(Question);
      const snapshot = versionRepo.create({
        question: { id: exists.id } as any,
        version: exists.version ?? 1,
        code: exists.code,
        session: exists.session ? ({ id: exists.session.id } as any) : null,
        text: exists.text,
        type: exists.type,
        weights: exists.weights,
        options: exists.options,
        is_critical: exists.is_critical,
        active: exists.active,
        order: exists.order,
        conditional_field: exists.conditional_field,
        conditional_value: exists.conditional_value,
        actors: exists.actors,
        date_created: exists.date_created,
        date_updated: exists.date_updated,
      });
      await versionRepo.save(snapshot);

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const { session_id, ...rest } = dto as any;
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const patch: any = {
        id,
        ...rest,
        version: (exists.version ?? 1) + 1,
      };
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      if (session_id) patch.session = { id: session_id };

      const saved = await questionRepo.save(patch);
      return questionRepo.findOne({
        where: { id: saved.id },
        relations: ['session'],
      });
    });
  }

  findAll() {
    return this.repo.find({
      relations: ['session'],
      order: { order: 'ASC', id: 'ASC' },
      where: { active: true },
    });
  }

  async findOne(id: number) {
    const q = await this.repo.findOne({
      where: { id },
      relations: ['session'],
    });
    if (!q) throw new NotFoundException('question.not_found');
    return q;
  }

  async softDelete(id: number) {
    const exists = await this.repo.findOne({ where: { id } });
    if (!exists) throw new NotFoundException('question.not_found');
    await this.repo.update(id, { active: false });
    return this.repo.findOne({ where: { id } });
  }

  async listVersions(questionId: number) {
    return this.versionRepo.find({
      where: { question: { id: questionId } },
      relations: ['session'],
      order: { version: 'DESC', id: 'DESC' },
    });
  }
}
