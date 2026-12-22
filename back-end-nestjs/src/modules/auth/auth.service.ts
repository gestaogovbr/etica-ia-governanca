/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */

import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { Administrador } from './entities/administrador.entity';
import { LoginDto } from './dto/login.dto';
import { LogsService } from '../logs/logs.service';
import { Request } from 'express';
import {
  MAX_SESSION_SECONDS,
  SessionClaims,
  jwtExpiresInSeconds,
  nowInSeconds,
} from './jwt.config';
import { AuthenticatedUser } from './jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Administrador)
    private readonly adminRepo: Repository<Administrador>,
    private readonly jwt: JwtService,
    private readonly logs: LogsService,
  ) {}

  /**
   * Renovacao deslizante: devolve um token novo quando restar menos da metade da
   * validade, sem ultrapassar MAX_SESSION_SECONDS contados do login (auth_time).
   * Retorna null quando nao ha o que renovar.
   */
  async renewIfNeeded(
    user: AuthenticatedUser,
  ): Promise<{ token: string; expiresAt: string } | null> {
    if (!user?.id || !user.exp || !user.auth_time) return null;

    const now = nowInSeconds();
    const ttl = jwtExpiresInSeconds();
    const remaining = user.exp - now;
    if (remaining > ttl / 2) return null;

    const sessionEnd = user.auth_time + MAX_SESSION_SECONDS;
    const expiresIn = Math.min(ttl, sessionEnd - now);
    if (expiresIn <= remaining) return null;

    const claims: SessionClaims = {
      id: user.id,
      admin: user.admin === true,
      auth_time: user.auth_time,
    };
    const token = await this.jwt.signAsync(claims, { expiresIn });
    return {
      token,
      expiresAt: new Date((now + expiresIn) * 1000).toISOString(),
    };
  }

  async login(dto: LoginDto, req: Request) {
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      (req as any).ip ||
      null;
    const ua = req.headers['user-agent'] as string;

    try {
      const user = await this.adminRepo
        .createQueryBuilder('a')
        .addSelect('a.password')
        .where('a.email = :email', { email: dto.email })
        .getOne();

      if (!user) throw new UnauthorizedException('login.invalid');
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call
      const ok = await bcrypt.compare(dto.password, (user as any).password);
      if (!ok) throw new UnauthorizedException('login.invalid');
      if (!user.active) throw new UnauthorizedException('login.inative');

      await this.adminRepo.update(user.id, { last_access: new Date() });

      // Sem dados pessoais no token: o restante e lido do banco a cada requisicao
      // (JwtStrategy.validate). Menus sao configuracao do frontend.
      const payload: SessionClaims = {
        id: user.id,
        admin: true,
        auth_time: nowInSeconds(),
      };
      const token = await this.jwt.signAsync(payload);

      void this.logs.write({
        user_id: user.id,
        user_email: user.email,
        ip,
        action: 'login',
        module: 'auth',
        route: '/auth/login',
        method: 'POST',
        status: 'SUCCESS',
        detail: { email: dto.email },
        user_agent: ua ?? null,
      });

      const { password, ...safe } = user as any;
      return { user: safe, token };
    } catch (err) {
      // falha de login
      void this.logs.write({
        user_id: null,
        user_email: dto.email,
        ip,
        action: 'login',
        module: 'auth',
        route: '/auth/login',
        method: 'POST',
        status: 'ERROR',
        detail: { email: dto.email, error: err?.message },
        user_agent: ua ?? null,
      });
      throw err;
    }
  }
}
