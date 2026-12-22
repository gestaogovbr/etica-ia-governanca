import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { GovbrController } from './govbr.controller';
import { GovbrService } from './govbr.service';
import { Administrador } from '../auth/entities/administrador.entity';
import { ProjectShare } from '../project/entities/project-share.entity';
import { buildJwtModuleOptions } from '../auth/jwt.config';

@Module({
  imports: [
    HttpModule,
    TypeOrmModule.forFeature([Administrador, ProjectShare]),
    // Mesma configuracao (segredo e validade) do AuthModule, lida via ConfigService.
    JwtModule.registerAsync({
      useFactory: buildJwtModuleOptions,
      inject: [ConfigService],
    }),
  ],
  controllers: [GovbrController],
  providers: [GovbrService],
})
export class GovbrModule {}
