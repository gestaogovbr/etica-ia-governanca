import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, IsNull, Repository } from 'typeorm';
import { ClassificationLevel } from './entities/classification-level.entity';
import { ClassificationLevelVersion } from './entities/classification-level-version.entity';
import { CreateClassificationLevelDto } from './dto/create-classification-level.dto';
import { UpdateClassificationLevelDto } from './dto/update-classification-level.dto';
import { ClassificationProfile } from '../classification-profile/entities/classification-profile.entity';

/** Campos cuja alteracao gera nova versao (tudo, exceto `active`). */
const CONTENT_FIELDS = [
  'classification_profile_id',
  'level_key',
  'display_order',
  'title',
  'subtitle',
  'description',
  'advice',
  'max_score',
  'max_percentage',
  'critical_trigger_threshold',
] as const;

@Injectable()
export class ClassificationLevelService {
  constructor(
    @InjectRepository(ClassificationLevel)
    private readonly repo: Repository<ClassificationLevel>,
    @InjectRepository(ClassificationLevelVersion)
    private readonly versionRepo: Repository<ClassificationLevelVersion>,
    @InjectRepository(ClassificationProfile)
    private readonly profileRepo: Repository<ClassificationProfile>,
  ) {}

  async findAll(profileId?: number, includeInactive = false) {
    const classificationProfileId = profileId ?? (await this.getDefaultProfileId());
    return this.repo.find({
      where: includeInactive
        ? { classification_profile_id: classificationProfileId }
        : { classification_profile_id: classificationProfileId, active: true },
      order: { display_order: 'ASC', id: 'ASC' },
    });
  }

  async create(dto: CreateClassificationLevelDto) {
    const classificationProfileId =
      dto.classification_profile_id ?? (await this.getDefaultProfileId());

    // (perfil, level_key) e unico: um nivel removido (inativo) com a mesma chave e
    // reativado com o novo conteudo; um ativo com a mesma chave e conflito.
    const existing = await this.repo.findOne({
      where: {
        classification_profile_id: classificationProfileId,
        level_key: dto.level_key,
      },
    });
    if (existing && existing.active !== false) {
      throw new ConflictException('classification_level.exists');
    }
    if (existing) {
      return this.applyPatchWithSnapshot(existing, {
        ...dto,
        classification_profile_id: classificationProfileId,
        active: true,
      });
    }

    const entity = this.repo.create({
      ...dto,
      classification_profile_id: classificationProfileId,
      active: dto.active ?? true,
      version: 1,
    });
    return this.repo.save(entity);
  }

  async update(id: number, dto: UpdateClassificationLevelDto) {
    const level = await this.repo.findOne({ where: { id } });
    if (!level) {
      throw new NotFoundException('classification_level.not_found');
    }

    if (
      dto.level_key !== undefined &&
      dto.level_key !== level.level_key
    ) {
      const profileId =
        dto.classification_profile_id ?? level.classification_profile_id;
      const clash = await this.repo.findOne({
        where: {
          classification_profile_id:
            profileId === null || profileId === undefined ? IsNull() : profileId,
          level_key: dto.level_key,
        },
      });
      if (clash && clash.id !== level.id) {
        throw new ConflictException('classification_level.exists');
      }
    }

    if (this.hasContentChange(level, dto)) {
      return this.applyPatchWithSnapshot(level, dto);
    }

    // So `active` (ou nada) mudou: salva no lugar, sem versao nova.
    Object.assign(level, dto);
    return this.repo.save(level);
  }

  // Exclusao logica: o nivel some das listas e do modo anonimo, mas a linha (e o
  // historico) permanece; reativavel por PUT { active: true }.
  async remove(id: number) {
    const level = await this.repo.findOne({ where: { id } });
    if (!level) {
      throw new NotFoundException('classification_level.not_found');
    }
    if (level.active !== false) {
      await this.repo.update(id, { active: false });
    }
    return { deleted: true, softDeleted: true };
  }

  async listVersions(levelId: number) {
    const level = await this.repo.findOne({ where: { id: levelId } });
    if (!level) {
      throw new NotFoundException('classification_level.not_found');
    }
    return this.versionRepo.find({
      where: { level: { id: levelId } },
      order: { version: 'DESC', id: 'DESC' },
    });
  }

  private hasContentChange(
    level: ClassificationLevel,
    dto: UpdateClassificationLevelDto,
  ): boolean {
    const incoming = dto as unknown as Record<string, unknown>;
    for (const field of CONTENT_FIELDS) {
      if (incoming[field] === undefined) continue;
      if (!this.sameValue((level as any)[field], incoming[field])) return true;
    }
    return false;
  }

  private sameValue(current: unknown, incoming: unknown) {
    const isNumeric = (v: unknown) =>
      v !== null &&
      v !== undefined &&
      v !== '' &&
      Number.isFinite(Number(v));
    // numeric(10,2) chega do banco como string ("70.00")
    if (isNumeric(current) && isNumeric(incoming)) {
      return Number(current) === Number(incoming);
    }
    const norm = (v: unknown) => (v === null || v === undefined ? '' : String(v).trim());
    return norm(current) === norm(incoming);
  }

  private applyPatchWithSnapshot(
    level: ClassificationLevel,
    dto: UpdateClassificationLevelDto & { active?: boolean },
  ) {
    return this.repo.manager.transaction(async (manager: EntityManager) => {
      const versionRepo = manager.getRepository(ClassificationLevelVersion);
      const levelRepo = manager.getRepository(ClassificationLevel);

      const snapshot = versionRepo.create({
        level: { id: level.id } as any,
        version: level.version ?? 1,
        classification_profile_id: level.classification_profile_id,
        level_key: level.level_key,
        display_order: level.display_order,
        title: level.title,
        subtitle: level.subtitle,
        description: level.description,
        advice: level.advice,
        max_score: level.max_score,
        max_percentage: level.max_percentage,
        critical_trigger_threshold: level.critical_trigger_threshold,
        active: level.active ?? true,
        date_created: level.date_created,
        date_updated: level.date_updated,
      });
      await versionRepo.save(snapshot);

      Object.assign(level, dto, { version: (level.version ?? 1) + 1 });
      return levelRepo.save(level);
    });
  }

  private async getDefaultProfileId() {
    let profile = await this.profileRepo.findOne({
      where: { profile_key: 'DEFAULT' },
    });

    if (!profile) {
      profile = await this.profileRepo.save(
        this.profileRepo.create({
          profile_key: 'DEFAULT',
          name: 'Classificacao Padrao',
          description:
            'Perfil criado automaticamente a partir das classificacoes existentes.',
          active: true,
        }),
      );
    }

    return profile.id;
  }
}
