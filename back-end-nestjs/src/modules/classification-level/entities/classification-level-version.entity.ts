import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  RelationId,
} from 'typeorm';
import { ClassificationLevel } from './classification-level.entity';

/** Retrato de um nível de classificação antes de cada alteração de conteúdo. */
@Entity('classification_levels_versions')
export class ClassificationLevelVersion {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ClassificationLevel, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'level_id' })
  level: ClassificationLevel;

  @RelationId((row: ClassificationLevelVersion) => row.level)
  level_id: number;

  @Index()
  @Column({ type: 'integer', default: 1 })
  version: number;

  @Column({ type: 'int', nullable: true })
  classification_profile_id: number | null;

  @Index()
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

  @Column({ default: true })
  active: boolean;

  @Column({ type: 'timestamp', nullable: true })
  date_created: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  date_updated: Date | null;
}
