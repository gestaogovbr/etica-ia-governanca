import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Administrador } from './entities/administrador.entity';
import { SessionClaims } from './jwt.config';

/** Forma de req.user em todas as rotas autenticadas. */
export type AuthenticatedUser = {
  id: number;
  email: string;
  name: string;
  social_number: string;
  admin: boolean;
  auth_time: number;
  exp: number;
};

function requireJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET must be defined in environment variables');
  }
  return secret;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    @InjectRepository(Administrador)
    private readonly adminRepo: Repository<Administrador>,
  ) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    super({
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: requireJwtSecret(),
    });
  }

  // O token carrega apenas {id, admin, auth_time}. Dados do usuario vem do banco a cada
  // requisicao (um SELECT por chave primaria): conta desativada/excluida perde acesso
  // imediatamente, sem esperar o token expirar.
  async validate(
    payload: Partial<SessionClaims> & { exp?: number },
  ): Promise<AuthenticatedUser> {
    const id = Number(payload?.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new UnauthorizedException('login.invalid');
    }

    const user = await this.adminRepo.findOne({ where: { id } });
    if (!user || user.active === false) {
      throw new UnauthorizedException('login.inative');
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      social_number: user.social_number,
      admin: payload.admin === true,
      auth_time: Number(payload.auth_time) || 0,
      exp: Number(payload.exp) || 0,
    };
  }
}
