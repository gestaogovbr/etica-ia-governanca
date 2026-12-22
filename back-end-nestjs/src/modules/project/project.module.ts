// src/modules/project/project.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Project } from './entities/project.entity';
import { ProjectShare } from './entities/project-share.entity';
import { ProjectService } from './project.service';
import { ProjectController } from './project.controller';
import { Administrador } from '../auth/entities/administrador.entity';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [TypeOrmModule.forFeature([Project, ProjectShare, Administrador]), NotificationModule],
  providers: [ProjectService],
  controllers: [ProjectController],
})
export class ProjectModule {}
