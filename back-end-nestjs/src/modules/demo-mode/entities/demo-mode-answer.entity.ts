import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { DemoModeAssessment } from './demo-mode-assessment.entity';

@Entity('demo_mode_answers')
@Unique(['assessment', 'question_id'])
export class DemoModeAnswer {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => DemoModeAssessment, (assessment) => assessment.answers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'assessment_id' })
  assessment: DemoModeAssessment;

  @Column({ type: 'int' })
  question_id: number;

  @Column({ type: 'int', nullable: true })
  question_version: number | null;

  @Column({ type: 'jsonb', nullable: true })
  value_parsed: any;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  points: number;
}
