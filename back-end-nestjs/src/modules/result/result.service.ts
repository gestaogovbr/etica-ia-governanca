import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  normalizeShareIdentifier,
  userShareIdentifiers,
} from '../../shared/utils/share-identifier';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Result } from './entities/result.entity';
import { Response } from '../response/entities/response.entity';
import { UpsertResultDto } from './dto/upsert-result.dto';

@Injectable()
export class ResultService {
  constructor(
    @InjectRepository(Result) private readonly resultRepo: Repository<Result>,
    @InjectRepository(Response)
    private readonly responseRepo: Repository<Response>,
  ) {}

  async upsert(dto: UpsertResultDto, user?: any) {
    const response = await this.responseRepo.findOne({
      where: { id: dto.response_id },
      relations: ['project', 'project.shares'],
    });
    if (!response) {
      throw new NotFoundException('response.not_found');
    }
    if (response.project?.active === false) {
      throw new NotFoundException('project.not_found');
    }
    this.ensureProjectAccess(response.project, user);

    // Relatorio imutavel: o resumo e gravado uma unica vez (ao finalizar). Chamadas
    // posteriores devolvem o existente sem alterar nada.
    const existing = await this.resultRepo.findOne({
      where: { response: { id: response.id } },
      relations: ['response', 'project'],
    });
    if (existing) return existing;

    const entity = this.resultRepo.create({
      response,
      project: response.project ?? null,
      summary: dto.summary,
    });
    return this.resultRepo.save(entity);
  }

  async findByResponse(responseId: number, user?: any) {
    const entity = await this.resultRepo.findOne({
      where: { response: { id: responseId } },
      relations: ['response', 'project', 'project.shares'],
    });
    if (!entity || entity.project?.active === false) {
      throw new NotFoundException('result.not_found');
    }
    this.ensureProjectAccess(entity.project, user);
    return {
      ...entity,
      project: entity.project
        ? {
            ...entity.project,
            shares: (entity.project.shares ?? []).filter(
              (share: any) => share?.active !== false,
            ),
          }
        : entity.project,
    };
  }

  private ensureProjectAccess(project: any, user: any) {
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
}
