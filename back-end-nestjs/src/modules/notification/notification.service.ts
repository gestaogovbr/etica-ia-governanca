import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { UserNotification } from './entities/user-notification.entity';
import { userShareIdentifiers } from '../../shared/utils/share-identifier';

export const NOTIFICATIONS_LIST_MAX = 30;

type NotificationRow = {
  id: number;
  type: string;
  seen_at: Date | null;
  date_created: Date;
  project_id: number;
  project_name: string;
  response_id: number | null;
  response_status: string | null;
  annotation_id: number | null;
  annotation_parent_id: number | null;
  question_text: string | null;
  actor_name: string | null;
};

const excerpt = (value: string | null, max = 90) => {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};

/**
 * Notificações do sino. Cada pessoa vê as suas (pela conta ou pelo identificador do convite)
 * e só enquanto ainda tem acesso ao projeto: projeto inativo ou convite revogado escondem a
 * notificação, sem apagar nada.
 */
@Injectable()
export class NotificationService {
  constructor(
    @InjectRepository(UserNotification)
    private readonly repo: Repository<UserNotification>,
  ) {}

  /** Grava as notificações, na transação de quem chama quando há `manager`. */
  async record(rows: Array<Partial<UserNotification>>, manager?: EntityManager) {
    const list = rows.filter((row) => row.recipient_user_id || row.recipient_identifier);
    if (!list.length) return;
    const repo = manager ? manager.getRepository(UserNotification) : this.repo;
    await repo.insert(list);
  }

  // Destinatário + acesso atual ao projeto (dono ou convite ativo).
  private scope(user: any) {
    const identifiers = userShareIdentifiers(user);
    const where = `
      (n.recipient_user_id = $1 OR n.recipient_identifier = ANY($2::text[]))
      AND (
        p.owner_id = $1
        OR EXISTS (
          SELECT 1 FROM project_shared_users s
          WHERE s.project_id = p.id AND s.active = true
            AND LOWER(s.social_number) = ANY($2::text[])
        )
      )`;
    return { where, params: [Number(user?.id) || 0, identifiers] as unknown[] };
  }

  async unseenCount(user: any) {
    const { where, params } = this.scope(user);
    const rows: Array<{ count: string }> = await this.repo.query(
      `SELECT COUNT(*)::text AS count
         FROM notifications n
         JOIN projects p ON p.id = n.project_id AND p.active = true
        WHERE n.seen_at IS NULL AND ${where}`,
      params,
    );
    return { count: Number(rows?.[0]?.count ?? 0) };
  }

  async list(user: any, limit = NOTIFICATIONS_LIST_MAX) {
    const { where, params } = this.scope(user);
    const size = Math.min(Math.max(Number(limit) || NOTIFICATIONS_LIST_MAX, 1), NOTIFICATIONS_LIST_MAX);
    const rows: NotificationRow[] = await this.repo.query(
      `SELECT n.id, n.type, n.seen_at, n.date_created, n.project_id, p.name AS project_name,
              n.response_id, r.status AS response_status,
              n.annotation_id, a.parent_id AS annotation_parent_id,
              q.text AS question_text, actor.name AS actor_name
         FROM notifications n
         JOIN projects p ON p.id = n.project_id AND p.active = true
         LEFT JOIN administradores actor ON actor.id = n.actor_id
         LEFT JOIN responses r ON r.id = n.response_id
         LEFT JOIN response_annotations a ON a.id = n.annotation_id
         LEFT JOIN questions q ON q.id = a.question_id
        WHERE ${where}
        ORDER BY n.date_created DESC, n.id DESC
        LIMIT ${size}`,
      params,
    );
    const { count } = await this.unseenCount(user);
    return {
      unseen_count: count,
      items: rows.map((row) => ({
        id: row.id,
        type: row.type,
        seen: !!row.seen_at,
        date_created: row.date_created,
        actor: { name: row.actor_name ?? null },
        project: { id: row.project_id, name: row.project_name },
        response: row.response_id ? { id: row.response_id, status: row.response_status } : null,
        annotation: row.annotation_id
          ? {
              id: row.annotation_id,
              root_id: row.annotation_parent_id ?? row.annotation_id,
              question_text_excerpt: excerpt(row.question_text),
            }
          : null,
      })),
    };
  }

  /** Marca como vistas as notificações informadas que são do próprio usuário. */
  async markSeen(user: any, ids: number[]) {
    const unique = Array.from(new Set((ids ?? []).map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0)));
    if (!unique.length) return { updated: 0 };
    const identifiers = userShareIdentifiers(user);
    const result: [unknown[], number] = await this.repo.query(
      `UPDATE notifications
          SET seen_at = now(), date_updated = now()
        WHERE id = ANY($1::int[]) AND seen_at IS NULL
          AND (recipient_user_id = $2 OR recipient_identifier = ANY($3::text[]))`,
      [unique, Number(user?.id) || 0, identifiers],
    );
    return { updated: Array.isArray(result) ? Number(result[1] ?? 0) : 0 };
  }
}
