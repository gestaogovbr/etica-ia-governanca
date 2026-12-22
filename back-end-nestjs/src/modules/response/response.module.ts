import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Response } from './entities/response.entity';
import { ResponseAnswer } from './entities/response-answer.entity';
import { ResponseService } from './response.service';
import { ResponseController } from './response.controller';
import { Project } from '../project/entities/project.entity';
import { Question } from '../question/entities/question.entity';
import { QuestionVersion } from '../question/entities/question-version.entity';
import { ResponseAnnotation } from './entities/response-annotation.entity';
import { ResponseAnnotationService } from './response-annotation.service';
import { ResponseAnnotationController } from './response-annotation.controller';
import { Administrador } from '../auth/entities/administrador.entity';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Response,
      ResponseAnswer,
      Project,
      Question,
      QuestionVersion,
      ResponseAnnotation,
      Administrador,
    ]),
    NotificationModule,
  ],
  providers: [ResponseService, ResponseAnnotationService],
  controllers: [ResponseController, ResponseAnnotationController],
})
export class ResponseModule {}
