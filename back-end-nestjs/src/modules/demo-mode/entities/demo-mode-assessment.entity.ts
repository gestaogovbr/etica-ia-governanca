import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { DemoModeAnswer } from './demo-mode-answer.entity';

@Entity('demo_mode_assessments')
export class DemoModeAssessment {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ type: 'uuid' })
  visit_id: string;

  @Column({ length: 20, default: 'IN_PROGRESS' })
  status: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  track_code: string | null;

  @Column({ type: 'int', nullable: true })
  classification_profile_id: number | null;

  @Column({ type: 'int', nullable: true })
  classification_levels_version: number | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  triage_level: string | null;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  completed_session_codes: string[];

  @Column({ type: 'varchar', length: 120, nullable: true })
  current_session_code: string | null;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  total_score: number;

  @Column({ type: 'varchar', length: 120, nullable: true })
  final_level: string | null;

  @Column({ type: 'timestamp', nullable: true })
  finished_at: Date | null;

  @OneToMany(() => DemoModeAnswer, (answer) => answer.assessment)
  answers: DemoModeAnswer[];

  @Index()
  @CreateDateColumn({ type: 'timestamp' })
  date_created: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  date_updated: Date;
}
