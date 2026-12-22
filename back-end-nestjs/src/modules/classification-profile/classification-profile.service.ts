import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClassificationProfile } from './entities/classification-profile.entity';
import { CreateClassificationProfileDto } from './dto/create-classification-profile.dto';
import { UpdateClassificationProfileDto } from './dto/update-classification-profile.dto';

const DEFAULT_PROFILE_KEY = 'DEFAULT';

@Injectable()
export class ClassificationProfileService {
  constructor(
    @InjectRepository(ClassificationProfile)
    private readonly repo: Repository<ClassificationProfile>,
  ) {}

  findAll() {
    return this.repo.find({
      where: { active: true },
      order: { name: 'ASC' },
    });
  }

  async findDefault() {
    let profile = await this.repo.findOne({
      where: { profile_key: DEFAULT_PROFILE_KEY },
    });
    if (!profile) {
      profile = this.repo.create({
        profile_key: DEFAULT_PROFILE_KEY,
        name: 'Classificacao Padrao',
        description:
          'Perfil criado automaticamente a partir das classificacoes existentes.',
        active: true,
      });
      profile = await this.repo.save(profile);
    }
    return profile;
  }

  async create(dto: CreateClassificationProfileDto) {
    const profileKey = this.normalizeProfileKey(dto.profile_key || dto.name);
    const exists = await this.repo.findOne({
      where: { profile_key: profileKey },
    });
    if (exists) throw new ConflictException('classification_profile.exists');

    const entity = this.repo.create({
      profile_key: profileKey,
      name: dto.name,
      description: dto.description ?? null,
      active: dto.active ?? true,
    });
    return this.repo.save(entity);
  }

  async update(id: number, dto: UpdateClassificationProfileDto) {
    const profile = await this.repo.findOne({ where: { id } });
    if (!profile) {
      throw new NotFoundException('classification_profile.not_found');
    }

    if (dto.profile_key) {
      const profileKey = this.normalizeProfileKey(dto.profile_key);
      if (profileKey !== profile.profile_key) {
        const exists = await this.repo.findOne({
          where: { profile_key: profileKey },
        });
        if (exists) throw new ConflictException('classification_profile.exists');
        profile.profile_key = profileKey;
      }
    }

    if (typeof dto.name !== 'undefined') profile.name = dto.name;
    if (typeof dto.description !== 'undefined') {
      profile.description = dto.description ?? null;
    }
    if (typeof dto.active !== 'undefined') profile.active = dto.active;

    return this.repo.save(profile);
  }

  async remove(id: number) {
    const profile = await this.repo.findOne({ where: { id } });
    if (!profile) {
      throw new NotFoundException('classification_profile.not_found');
    }
    if (profile.profile_key === DEFAULT_PROFILE_KEY) {
      throw new ConflictException('classification_profile.default_required');
    }
    profile.active = false;
    return this.repo.save(profile);
  }

  private normalizeProfileKey(value: string) {
    const normalized = String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .toUpperCase();
    return normalized || DEFAULT_PROFILE_KEY;
  }
}
