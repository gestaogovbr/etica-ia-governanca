import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type AnnotationLink = { label: string | null; url: string };
export type AnnotationMention = { user_id: number; name: string };

/**
 * Anotação de uma questão numa avaliação (response_annotations). Colunas de FK simples:
 * as relações são resolvidas no service. parent_id nulo = raiz do thread.
 */
@Entity('response_annotations')
export class ResponseAnnotation {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer' })
  response_id: number;

  @Column({ type: 'integer' })
  question_id: number;

  // Versão da questão exibida quando a anotação foi registrada.
  @Column({ type: 'integer' })
  question_version: number;

  @Column({ type: 'integer', nullable: true })
  parent_id: number | null;

  @Column({ type: 'text', default: '' })
  text: string;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  links: AnnotationLink[];

  // Retrato de quem foi citado (id e nome no momento do registro).
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  mentions: AnnotationMention[];

  @Column({ type: 'integer', nullable: true })
  author_id: number | null;

  @Column({ type: 'timestamp', nullable: true })
  resolved_at: Date | null;

  @Column({ type: 'integer', nullable: true })
  resolved_by: number | null;

  @CreateDateColumn({ type: 'timestamp' })
  date_created: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  date_updated: Date;
}
