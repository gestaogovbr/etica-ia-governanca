import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('classification_levels')
export class ClassificationLevel {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int', nullable: true })
  classification_profile_id: number | null;

  @Column({ length: 60 })
  level_key: string;

  @Column({ type: 'int', default: 0 })
  display_order: number;

  @Column({ length: 120 })
  title: string;

  @Column({ length: 120 })
  subtitle: string;

  @Column('text')
  description: string;

  @Column('text')
  advice: string;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  max_score: number | null;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  max_percentage: number | null;

  @Column('int', { nullable: true })
  critical_trigger_threshold: number | null;

  // Versao atual; a anterior fica em classification_levels_versions a cada alteracao.
  @Column({ type: 'integer', default: 1 })
  version: number;

  // Exclusao logica (DELETE marca inativo; reativavel por PUT).
  @Column({ default: true })
  active: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  date_created: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  date_updated: Date;
}
