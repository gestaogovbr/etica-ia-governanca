import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClassificationLevel } from '../classification-level/entities/classification-level.entity';
import { ClassificationProfile } from '../classification-profile/entities/classification-profile.entity';
import { Question } from '../question/entities/question.entity';
import { Session } from '../session/entities/session.entity';

@Injectable()
export class PublicDataService {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepo: Repository<Session>,
    @InjectRepository(Question)
    private readonly questionRepo: Repository<Question>,
    @InjectRepository(ClassificationLevel)
    private readonly classificationLevelRepo: Repository<ClassificationLevel>,
    @InjectRepository(ClassificationProfile)
    private readonly classificationProfileRepo: Repository<ClassificationProfile>,
  ) {}

  async getAnonymousResponsesData() {
    const [
      sessions,
      questions,
      classificationLevels,
      defaultClassificationProfile,
    ] = await Promise.all([
      this.sessionRepo.find({
        where: { active: true, is_testing: false },
        order: { priority: 'ASC', id: 'ASC' },
      }),
      this.questionRepo
        .createQueryBuilder('question')
        .innerJoinAndSelect('question.session', 'session')
        .where('question.active = :questionActive', { questionActive: true })
        .andWhere('session.active = :sessionActive', { sessionActive: true })
        .andWhere('session.is_testing = :isTesting', { isTesting: false })
        .orderBy('session.priority', 'ASC')
        .addOrderBy('question.order', 'ASC')
        .addOrderBy('question.id', 'ASC')
        .getMany(),
      this.classificationLevelRepo.find({
        where: { active: true },
        order: {
          classification_profile_id: 'ASC',
          display_order: 'ASC',
          id: 'ASC',
        },
      }),
      this.classificationProfileRepo.findOne({
        where: { profile_key: 'DEFAULT', active: true },
      }),
    ]);

    return {
      sessions,
      questions,
      classificationLevels,
      defaultClassificationProfileId: defaultClassificationProfile?.id ?? null,
    };
  }
}
