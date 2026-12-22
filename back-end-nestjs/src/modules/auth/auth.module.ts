import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { Administrador } from './entities/administrador.entity';
import { JwtStrategy } from './jwt.strategy';
import { AdminGuard } from './admin.guard';
import { LogsModule } from '../logs/logs.module';
import { buildJwtModuleOptions } from './jwt.config';

@Module({
  imports: [
    TypeOrmModule.forFeature([Administrador]),
    JwtModule.registerAsync({
      useFactory: buildJwtModuleOptions,
      inject: [ConfigService],
    }),
    LogsModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, AdminGuard],
  exports: [AuthService, AdminGuard],
})
export class AuthModule {}
