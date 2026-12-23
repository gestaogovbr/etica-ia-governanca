/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
// src/modules/project/project.service.ts
import {
  GOVBR_POSITION,
  normalizeShareIdentifier,
  userShareIdentifiers,
} from '../../shared/utils/share-identifier';
import { Administrador } from '../auth/entities/administrador.entity';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { Project } from './entities/project.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectShare } from './entities/project-share.entity';
import { ProjectShareDto } from './dto/project-share.dto';
import { findProjectParticipants } from './project-participants';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class ProjectService {
  constructor(
    @InjectRepository(Project)
    private readonly repo: Repository<Project>,
    @InjectRepository(ProjectShare)
    private readonly shareRepo: Repository<ProjectShare>,
    @InjectRepository(Administrador)
    private readonly adminRepo: Repository<Administrador>,
    private readonly notifications: NotificationService,
  ) {}

  async create(dto: CreateProjectDto, user: any) {
    const project = this.repo.create({
      ...dto,
      owner: user?.id ? ({ id: user.id } as any) : null,
    });
    return this.repo.save(project);
  }

  async findAll(user: any) {
    if (!user?.id) return [];
    const shareIdentifiers = this.getUserShareIdentifiers(user);
    const qb = this.repo
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.owner', 'owner')
      .leftJoin('project.shares', 'share', 'share.active = :shareActive', {
          shareActive: true,
        })
      .loadRelationCountAndMap(
        'project.responses_count',
        'project.responses',
        'finishedResponses',
        (qb) => qb.where('finishedResponses.status = :status', { status: 'FINISHED' }),
      )
      .loadRelationCountAndMap(
        'project.in_progress_count',
        'project.responses',
        'inProgressResponses',
        (qb) =>
          qb.where('inProgressResponses.status = :inProgressStatus', {
            inProgressStatus: 'SUBMITTED',
          }),
      )
      .where('project.active = :active', { active: true })
      .andWhere(
        new Brackets((qbWhere) => {
          qbWhere.where('project.owner_id = :ownerId', { ownerId: user.id });
          if (shareIdentifiers.length) {
            qbWhere.orWhere(
              'LOWER(share.social_number) IN (:...shareIdentifiers)',
              { shareIdentifiers },
            );
          }
        }),
      );

    const projects = await qb
      .distinct(true)
      .orderBy('project.id', 'DESC')
      .getMany();

    return projects.map((project) => ({
      ...project,
      is_owner: project.owner_id === user.id,
      shared_with_me:
        project.owner_id != null && project.owner_id !== user.id ? true : false,
    }));
  }

  async findOne(id: number, user: any) {
    const project = await this.findProjectWithAccess(id, user);
    if (!project) throw new NotFoundException('project.not_found');
    return project;
  }

  async update(id: number, dto: UpdateProjectDto, user: any) {
    await this.ensureOwnerAccess(id, user);
    await this.repo.update(id, dto);
    return this.repo.findOne({ where: { id } });
  }

  async remove(id: number, user: any) {
    await this.ensureOwnerAccess(id, user);
    await this.repo.update(id, { active: false });
    return { success: true, softDeleted: true };
  }

  async listShares(projectId: number, user: any) {
    await this.ensureContributorAccess(projectId, user);
    const shares = await this.shareRepo.find({
      where: { project: { id: projectId }, active: true },
      order: { date_created: 'ASC' },
    });
    const linked = await this.findLinkedUsers(
      shares.map((share) => share.social_number),
    );
    return shares.map((share) => ({
      ...share,
      user: linked.get(this.normalizeShareIdentifier(share.social_number)) ?? null,
    }));
  }

  /**
   * Usuario conhecido por tras de cada identificador de compartilhamento: e-mail (contas
   * admin e gov.br) ou CPF canonico 000.000.000-00 (so contas gov.br). Nao ha FK; o vinculo
   * e o mesmo casamento de texto do controle de acesso (userShareIdentifiers). Sem usuario
   * vinculado (ex.: convidado antes do primeiro acesso) a linha volta sem `user`.
   */
  private async findLinkedUsers(
    identifiers: string[],
  ): Promise<Map<string, { name: string | null; email: string | null }>> {
    const linked = new Map<string, { name: string | null; email: string | null }>();
    const normalized = Array.from(
      new Set(
        identifiers
          .map((value) => this.normalizeShareIdentifier(value))
          .filter((value) => !!value),
      ),
    );
    if (!normalized.length) return linked;

    const emails = normalized.filter((value) => value.includes('@'));
    const cpfs = normalized.filter((value) => !value.includes('@'));
    const conditions: string[] = [];
    const params: Record<string, unknown> = {};
    if (emails.length) {
      conditions.push('LOWER(account.email) IN (:...emails)');
      params.emails = emails;
    }
    if (cpfs.length) {
      conditions.push('account.social_number IN (:...cpfs)');
      params.cpfs = cpfs;
    }

    const accounts = await this.adminRepo
      .createQueryBuilder('account')
      .select([
        'account.id',
        'account.name',
        'account.email',
        'account.social_number',
      ])
      .where(conditions.join(' OR '), params)
      .getMany();

    for (const account of accounts) {
      const entry = {
        name: account.name ?? null,
        email: account.email ?? null,
      };
      for (const key of userShareIdentifiers(account)) {
        if (normalized.includes(key) && !linked.has(key)) linked.set(key, entry);
      }
    }
    return linked;
  }

  /** Lista do "@" das anotacoes: dono e convidados ativos com conta, sem quem pede. */
  async listParticipants(projectId: number, user: any) {
    const project = await this.ensureContributorAccess(projectId, user);
    const participants = await findProjectParticipants(this.adminRepo, project);
    return participants.filter((item) => String(item.user_id) !== String(user.id));
  }

  async addShare(projectId: number, dto: ProjectShareDto, user: any) {
    const project = await this.ensureContributorAccess(projectId, user);
    let identifier = this.normalizeShareIdentifier(dto.social_number);
    if (!identifier) throw new ForbiddenException('project.share_invalid');

    // Compartilhamento por e-mail de servidor ja cadastrado via gov.br: grava o CPF
    // (identidade estavel). E-mail ainda nao cadastrado fica pendente e e convertido
    // em CPF no primeiro login gov.br dessa pessoa (GovbrService.claimPendingShares).
    if (identifier.includes('@')) {
      const account = await this.adminRepo.findOne({
        where: { email: identifier, position: GOVBR_POSITION },
      });
      if (account?.social_number) {
        identifier = this.normalizeShareIdentifier(account.social_number);
      }
    }

    if (this.getUserShareIdentifiers(project.owner).includes(identifier)) {
      throw new ForbiddenException('project.share_invalid_owner');
    }

    const exists = await this.shareRepo
      .createQueryBuilder('share')
      .where('share.project_id = :projectId', { projectId: project.id })
      .andWhere('LOWER(share.social_number) = :identifier', { identifier })
      .orderBy('share.active', 'DESC')
      .addOrderBy('share.id', 'ASC')
      .getOne();
    if (exists) {
      if (exists.active === false) {
        // Reconvite de quem foi removido: reativa o mesmo registro.
        exists.active = true;
        const reactivated = await this.shareRepo.save(exists);
        await this.notifyShared(project.id, identifier, user);
        return reactivated;
      }
      return exists;
    }

    const share = this.shareRepo.create({
      project: { id: project.id } as any,
      social_number: identifier,
      active: true,
    });
    const saved = await this.shareRepo.save(share);
    await this.notifyShared(project.id, identifier, user);
    return saved;
  }

  // Quem recebe o projeto é avisado: pela conta, se já existe (mesmo casamento de e-mail ou
  // CPF canônico do controle de acesso), ou pelo identificador, visto no primeiro acesso.
  private async notifyShared(projectId: number, identifier: string, user: any) {
    const account = await this.adminRepo
      .createQueryBuilder('account')
      .select(['account.id'])
      .where('(LOWER(account.email) = :identifier OR account.social_number = :identifier)', { identifier })
      .andWhere('account.active = :active', { active: true })
      .getOne();
    if (account && String(account.id) === String(user?.id)) return;
    await this.notifications.record([
      {
        recipient_user_id: account?.id ?? null,
        recipient_identifier: account ? null : identifier,
        type: 'project_shared',
        project_id: projectId,
        actor_id: user?.id ?? null,
      },
    ]);
  }

  async removeShare(projectId: number, shareId: number, user: any) {
    await this.ensureOwnerAccess(projectId, user);
    const share = await this.shareRepo.findOne({
      where: { id: shareId, project: { id: projectId }, active: true },
    });
    if (!share) throw new NotFoundException('project.share_not_found');
    // Exclusao logica: o convite fica registrado como inativo.
    await this.shareRepo.update(share.id, { active: false });
    return { success: true };
  }

  private async findProjectWithAccess(id: number, user: any) {
    if (!user?.id) throw new ForbiddenException('project.forbidden');
    const shareIdentifiers = this.getUserShareIdentifiers(user);
    const qb = this.repo
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.owner', 'owner')
      .leftJoin('project.shares', 'share', 'share.active = :shareActive', {
          shareActive: true,
        })
      .loadRelationCountAndMap(
        'project.responses_count',
        'project.responses',
        'finishedResponses',
        (qb) => qb.where('finishedResponses.status = :status', { status: 'FINISHED' }),
      )
      .where('project.id = :id', { id })
      .andWhere(
        new Brackets((qbWhere) => {
          qbWhere.where('project.owner_id = :ownerId', { ownerId: user.id });
          if (shareIdentifiers.length) {
            qbWhere.orWhere(
              'LOWER(share.social_number) IN (:...shareIdentifiers)',
              { shareIdentifiers },
            );
          }
        }),
      )
      .andWhere('project.active = :active', { active: true })
      .distinct(true);

    return qb.getOne();
  }

  private async ensureOwnerAccess(projectId: number, user: any) {
    if (!user?.id) throw new ForbiddenException('project.forbidden');
    const project = await this.repo.findOne({
      where: { id: projectId, active: true },
      relations: ['owner'],
    });
    if (!project) throw new NotFoundException('project.not_found');
    if (project.owner_id !== user.id) {
      throw new ForbiddenException('project.forbidden');
    }
    return project;
  }

  private async ensureContributorAccess(projectId: number, user: any) {
    if (!user?.id) throw new ForbiddenException('project.forbidden');
    const project = await this.repo.findOne({
      where: { id: projectId, active: true },
      relations: ['owner', 'shares'],
    });
    if (!project) throw new NotFoundException('project.not_found');
    if (project.owner_id === user.id) return project;
    const shareIdentifiers = this.getUserShareIdentifiers(user);
    const hasShare = (project.shares ?? []).some(
      (share: any) =>
        share?.active !== false &&
        shareIdentifiers.includes(this.normalizeShareIdentifier(share?.social_number)),
    );
    if (!hasShare) throw new ForbiddenException('project.forbidden');
    return project;
  }

  private getUserShareIdentifiers(user: any): string[] {
    return userShareIdentifiers(user);
  }

  private normalizeShareIdentifier(value?: string | null): string {
    return normalizeShareIdentifier(value);
  }
}
