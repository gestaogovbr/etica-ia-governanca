import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type NotificationType =
  | 'annotation_mention'
  | 'annotation_reply'
  | 'annotation_resolved'
  | 'project_shared';

/** Notificação do sino (tabela notifications). FKs simples; os nomes vêm por consulta. */
@Entity('notifications')
export class UserNotification {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer', nullable: true })
  recipient_user_id: number | null;

  // Convite para quem ainda não tem conta: e-mail minúsculo ou CPF canônico.
  @Column({ type: 'varchar', length: 150, nullable: true })
  recipient_identifier: string | null;

  @Column({ type: 'varchar', length: 40 })
  type: NotificationType;

  @Column({ type: 'integer' })
  project_id: number;

  @Column({ type: 'integer', nullable: true })
  response_id: number | null;

  @Column({ type: 'integer', nullable: true })
  annotation_id: number | null;

  @Column({ type: 'integer', nullable: true })
  actor_id: number | null;

  @Column({ type: 'timestamp', nullable: true })
  seen_at: Date | null;

  @CreateDateColumn({ type: 'timestamp' })
  date_created: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  date_updated: Date;
}
