import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('classification_profiles')
export class ClassificationProfile {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 60, unique: true })
  profile_key: string;

  @Column({ length: 120 })
  name: string;

  @Column('text', { nullable: true })
  description: string | null;

  @Column({ default: true })
  active: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  date_created: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  date_updated: Date;
}
