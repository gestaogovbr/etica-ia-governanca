import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClassificationLevel } from './entities/classification-level.entity';
import { ClassificationLevelVersion } from './entities/classification-level-version.entity';
import { ClassificationLevelService } from './classification-level.service';
import { ClassificationLevelController } from './classification-level.controller';
import { ClassificationProfile } from '../classification-profile/entities/classification-profile.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ClassificationLevel,
      ClassificationLevelVersion,
      ClassificationProfile,
    ]),
  ],
  controllers: [ClassificationLevelController],
  providers: [ClassificationLevelService],
  exports: [ClassificationLevelService],
})
export class ClassificationLevelModule {}
