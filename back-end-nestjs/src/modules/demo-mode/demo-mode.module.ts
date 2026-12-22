import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { DemoModeAssessment } from './entities/demo-mode-assessment.entity';
import { DemoModeAnswer } from './entities/demo-mode-answer.entity';
import { DemoModeService } from './demo-mode.service';
import { DemoModeController } from './demo-mode.controller';
import { DemoModeThrottlerGuard } from './demo-mode-throttler.guard';
import { Question } from '../question/entities/question.entity';
import { ClassificationLevel } from '../classification-level/entities/classification-level.entity';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      { name: 'perIp', limit: 120, ttl: 60_000 },
      { name: 'total', limit: 600, ttl: 60_000 },
    ]),
    TypeOrmModule.forFeature([
      DemoModeAssessment,
      DemoModeAnswer,
      Question,
      ClassificationLevel,
    ]),
  ],
  controllers: [DemoModeController],
  providers: [DemoModeService, DemoModeThrottlerGuard],
})
export class DemoModeModule {}
