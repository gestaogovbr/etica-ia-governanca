import { Repository } from 'typeorm';
import { Administrador } from '../auth/entities/administrador.entity';
import {
  normalizeShareIdentifier,
  userShareIdentifiers,
} from '../../shared/utils/share-identifier';

export type ProjectParticipant = { user_id: number; name: string };

type ParticipantProject = {
  owner_id: number;
  shares?: Array<{ social_number: string; active?: boolean }> | null;
};

/**
 * Pessoas com conta que participam do projeto: o dono e os convidados ativos cujo
 * identificador (e-mail ou CPF canônico) casa com uma conta ativa, pelo mesmo casamento
 * de texto do controle de acesso (userShareIdentifiers). Convite sem conta ainda não entra.
 * Base da lista de citação (@) das anotações.
 */
export async function findProjectParticipants(
  adminRepo: Repository<Administrador>,
  project: ParticipantProject,
): Promise<ProjectParticipant[]> {
  const byId = new Map<number, ProjectParticipant>();

  if (project.owner_id) {
    const owner = await adminRepo.findOne({
      where: { id: project.owner_id, active: true },
      select: ['id', 'name'],
    });
    if (owner) byId.set(owner.id, { user_id: owner.id, name: owner.name });
  }

  const identifiers = Array.from(
    new Set(
      (project.shares ?? [])
        .filter((share) => share?.active !== false)
        .map((share) => normalizeShareIdentifier(share.social_number))
        .filter((value) => !!value),
    ),
  );
  if (identifiers.length) {
    const emails = identifiers.filter((value) => value.includes('@'));
    const cpfs = identifiers.filter((value) => !value.includes('@'));
    const conditions: string[] = [];
    const params: Record<string, unknown> = { active: true };
    if (emails.length) {
      conditions.push('LOWER(account.email) IN (:...emails)');
      params.emails = emails;
    }
    if (cpfs.length) {
      conditions.push('account.social_number IN (:...cpfs)');
      params.cpfs = cpfs;
    }
    const accounts = await adminRepo
      .createQueryBuilder('account')
      .select(['account.id', 'account.name', 'account.email', 'account.social_number'])
      .where(`(${conditions.join(' OR ')})`, params)
      .andWhere('account.active = :active')
      .getMany();
    for (const account of accounts) {
      const matches = userShareIdentifiers(account).some((key) => identifiers.includes(key));
      if (matches && !byId.has(account.id)) {
        byId.set(account.id, { user_id: account.id, name: account.name });
      }
    }
  }

  return Array.from(byId.values()).sort((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }),
  );
}

/** Dono ou convidado ativo (admin só se também for um dos dois). */
export function isProjectParticipant(
  project: ParticipantProject | null | undefined,
  user: { id?: number | string; email?: string | null; social_number?: string | null } | null | undefined,
): boolean {
  if (!project || !user?.id) return false;
  if (String(project.owner_id) === String(user.id)) return true;
  const identifiers = userShareIdentifiers(user);
  return (project.shares ?? []).some(
    (share) =>
      share?.active !== false &&
      identifiers.includes(normalizeShareIdentifier(share?.social_number)),
  );
}
