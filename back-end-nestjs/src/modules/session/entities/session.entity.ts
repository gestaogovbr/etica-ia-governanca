import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { Question } from '../../question/entities/question.entity';

export type SessionLearningResource = {
  text: string;
  url?: string | null;
  // Exibe o item só quando o percentual da seção no resultado for <= max_percentage.
  max_percentage?: number | null;
};

@Entity('sessions')
export class Session {
  @PrimaryGeneratedColumn() id: number;

  @Index({ unique: true })
  @Column({ length: 120 })
  code: string;

  @Column({ length: 200 }) name: string;
  @Column('text') description: string;

  @Column('int', { default: 0 }) priority: number;
  // Informativo (não aparece no relatório); opcional.
  @Column({ type: 'text', nullable: true }) ethical_principles: string | null;
  // Trilhas e recursos de apoio exibidos no resultado para esta seção.
  @Column({ type: 'jsonb', nullable: true })
  learning_resources: SessionLearningResource[] | null;

  @Column({ default: true }) active: boolean;
  @Column({ default: false }) is_triage: boolean;
  @Column({ default: false }) is_testing: boolean;
  @Column({ type: 'varchar', length: 120, nullable: true })
  next_session_code: string | null;
  @Column({ type: 'jsonb', nullable: true }) triage_config: any | null;
  @Column({ type: 'int', nullable: true })
  classification_profile_id: number | null;

  @CreateDateColumn({ type: 'timestamp' }) date_created: Date;
  @UpdateDateColumn({ type: 'timestamp' }) date_updated: Date;

  @OneToMany(() => Question, (q) => q.session) questions: Question[];
}
