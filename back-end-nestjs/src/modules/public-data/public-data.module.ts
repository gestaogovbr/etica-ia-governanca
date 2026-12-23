import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClassificationLevel } from '../classification-level/entities/classification-level.entity';
import { ClassificationProfile } from '../classification-profile/entities/classification-profile.entity';
import { Question } from '../question/entities/question.entity';
import { Session } from '../session/entities/session.entity';
import { PublicDataController } from './public-data.controller';
import { PublicDataService } from './public-data.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Session,
      Question,
      ClassificationLevel,
      ClassificationProfile,
    ]),
  ],
  controllers: [PublicDataController],
  providers: [PublicDataService],
})
export class PublicDataModule {}
