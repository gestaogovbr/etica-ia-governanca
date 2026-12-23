import { ConfigService } from '@nestjs/config';
import { JwtModuleOptions } from '@nestjs/jwt';

// 8 horas. Numerico (segundos): SignOptions.expiresIn nao aceita string vinda do env.
export const DEFAULT_JWT_EXPIRES_IN_SECONDS = 8 * 60 * 60;

// Teto absoluto de uma sessao (renovacoes deslizantes nao ultrapassam este limite
// contado a partir de auth_time).
export const MAX_SESSION_SECONDS = 12 * 60 * 60;

export function jwtExpiresInSeconds(config?: ConfigService): number {
  const raw =
    config?.get<string>('JWT_EXPIRES_IN_SECONDS') ??
    process.env.JWT_EXPIRES_IN_SECONDS;
  const parsed = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0
    ? parsed
    : DEFAULT_JWT_EXPIRES_IN_SECONDS;
}

export function buildJwtModuleOptions(config: ConfigService): JwtModuleOptions {
  const secret = config.get<string>('JWT_SECRET');
  if (!secret) {
    throw new Error('JWT_SECRET must be defined in environment variables');
  }
  return {
    secret,
    signOptions: { expiresIn: jwtExpiresInSeconds(config) },
  };
}

/** Claims assinados no token de sessao. Sem dados pessoais: o resto vem do banco. */
export type SessionClaims = {
  id: number;
  admin: boolean;
  auth_time: number; // epoch em segundos do login (nao muda em renovacoes)
};

export const nowInSeconds = () => Math.floor(Date.now() / 1000);
