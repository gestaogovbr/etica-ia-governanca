/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */

import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import type { Request } from 'express';
import { firstValueFrom } from 'rxjs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as crypto from 'crypto';
import * as jwt from 'jsonwebtoken';
import { JwtService } from '@nestjs/jwt';
import { Administrador } from '../auth/entities/administrador.entity';
import { SessionClaims, nowInSeconds } from '../auth/jwt.config';
import { ProjectShare } from '../project/entities/project-share.entity';
import {
  GOVBR_POSITION,
  normalizeShareIdentifier,
} from '../../shared/utils/share-identifier';

type GovbrTokenResponse = {
  access_token: string;
  id_token?: string;
  token_type?: string;
  expires_in?: number;
  refresh_token?: string;
  scope?: string;
};

type GovbrProfile = {
  name?: string;
  email?: string | null;
  social_number?: string | null;
  raw?: any;
};

/**
 * Codigos fixos devolvidos a SPA em /auth/signin?govbr_error=<codigo>. Nenhum texto
 * vindo do gov.br ou de excecoes internas e repassado ao navegador.
 */
export type GovbrErrorCode =
  | 'cancelled'
  | 'invalid_state'
  | 'failed'
  | 'inactive'
  | 'conflict';

export class GovbrFlowError extends Error {
  constructor(
    public readonly code: GovbrErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'GovbrFlowError';
  }
}

type GovbrLogDetails = Record<string, unknown>;

@Injectable()
export class GovbrService {
  private readonly logger = new Logger(GovbrService.name);
  private readonly pkceStore = new Map<
    string,
    { codeVerifier: string; expiresAt: number }
  >();
  private readonly baseAuthUrl =
    process.env.GOVBR_AUTH_URL ||
    `${process.env.GOVBR_BASE_URL || 'https://sso.acesso.gov.br'}/authorize`;
  private readonly tokenUrl =
    process.env.GOVBR_TOKEN_URL ||
    `${process.env.GOVBR_BASE_URL || 'https://sso.acesso.gov.br'}/token`;
  private readonly userinfoUrl =
    process.env.GOVBR_USERINFO_URL ||
    `${process.env.GOVBR_API_BASE_URL || 'https://api.acesso.gov.br'}/userinfo`;
  private readonly redirectUri =
    process.env.GOVBR_REDIRECT_URI || 'http://localhost:8080/retornoWebHook';
  private readonly frontendOrigin =
    process.env.GOVBR_FRONTEND_ORIGIN || 'http://localhost:3000';
  private readonly scope = process.env.GOVBR_SCOPE || 'openid email profile';
  private readonly stateSecret =
    process.env.GOVBR_STATE_SECRET || process.env.JWT_SECRET || '';

  constructor(
    private readonly http: HttpService,
    @InjectRepository(Administrador)
    private readonly adminRepo: Repository<Administrador>,
    @InjectRepository(ProjectShare)
    private readonly shareRepo: Repository<ProjectShare>,
    private readonly jwtService: JwtService,
  ) {
    if (!this.stateSecret) {
      throw new Error(
        'GOVBR_STATE_SECRET ou JWT_SECRET deve estar definido para assinar o state do gov.br',
      );
    }
  }

  /**
   * Origin da SPA derivado da propria requisicao (front e API compartilham o host em
   * todos os ambientes). Nao aceita origin vindo de parametro: um site externo nao
   * controla Host/X-Forwarded-Host numa navegacao do navegador.
   */
  requestOrigin(req: Request): string {
    const proto = (
      this.firstHeaderValue(req.headers['x-forwarded-proto']) ||
      req.protocol ||
      ''
    ).toLowerCase();
    const host = (
      this.firstHeaderValue(req.headers['x-forwarded-host']) ||
      req.headers.host ||
      ''
    ).toLowerCase();

    const protoOk = proto === 'http' || proto === 'https';
    const hostOk = /^[a-z0-9.-]+(:\d{1,5})?$/.test(host);
    if (protoOk && hostOk) return `${proto}://${host}`;

    this.logGovbr('warn', 'Govbr request origin unavailable, using fallback', {
      proto_ok: protoOk,
      host_ok: hostOk,
      fallback: this.frontendOrigin,
    });
    return this.frontendOrigin;
  }

  successRedirectUrl(origin: string, token: string) {
    // Fragmento: nao e enviado ao servidor; a SPA o remove do historico ao ler.
    return `${origin}/auth/callback#token=${encodeURIComponent(token)}`;
  }

  errorRedirectUrl(origin: string, code: GovbrErrorCode) {
    return `${origin}/auth/signin?govbr_error=${code}`;
  }

  classifyError(err: unknown): GovbrErrorCode {
    return err instanceof GovbrFlowError ? err.code : 'failed';
  }

  private firstHeaderValue(value: string | string[] | undefined) {
    const raw = Array.isArray(value) ? value[0] : value;
    return raw?.split(',')[0]?.trim() ?? '';
  }

  async buildAuthorizeUrl(origin: string) {
    const clientId = this.normalizeGovbrClientId(process.env.GOVBR_CLIENT_ID);
    const clientSecret = process.env.GOVBR_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      throw new BadRequestException(
        'Defina GOVBR_CLIENT_ID e GOVBR_CLIENT_SECRET para habilitar o login com gov.br',
      );
    }

    const codeVerifier = this.generateCodeVerifier();
    const codeChallenge = this.toCodeChallenge(codeVerifier);

    const state = await this.jwtService.signAsync(
      {
        origin,
        ts: Date.now(),
      },
      {
        secret: this.stateSecret,
        expiresIn: '10m',
      },
    );
    this.storePkce(state, codeVerifier);

    const stateHash = this.hashForLog(state);
    this.logGovbr('info', 'Govbr authorize URL generated', {
      state_hash: stateHash,
      origin,
      auth_url: this.urlForLog(this.baseAuthUrl),
      token_url: this.urlForLog(this.tokenUrl),
      userinfo_url: this.urlForLog(this.userinfoUrl),
      redirect_uri: this.redirectUri,
      frontend_origin: this.frontendOrigin,
      client_id: clientId,
      scope: this.scope,
      basic_auth_override_configured: Boolean(process.env.GOVBR_BASIC_AUTH),
      basic_auth_override_used: false,
    });

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: this.redirectUri,
      scope: this.scope,
      state,
      nonce: crypto.randomBytes(16).toString('hex'),
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    return `${this.baseAuthUrl}?${params.toString()}`;
  }

  async handleCallback(code?: string, state?: string) {
    const stateHash = this.hashForLog(state);
    this.logGovbr('info', 'Govbr callback received', {
      state_hash: stateHash,
      has_code: Boolean(code),
      has_state: Boolean(state),
    });

    if (!code) {
      throw new GovbrFlowError(
        'failed',
        'Código de autorização ausente no retorno do gov.br',
      );
    }

    const statePayload = await this.verifyState(state);
    this.logGovbr('info', 'Govbr state verified', {
      state_hash: stateHash,
      origin: statePayload?.origin ?? null,
    });

    const codeVerifier = this.consumePkce(state);
    this.logGovbr('info', 'Govbr PKCE verifier consumed', {
      state_hash: stateHash,
    });

    const tokenSet = await this.exchangeCodeForTokens(code, codeVerifier, {
      state_hash: stateHash,
    });
    const profile = await this.resolveProfile(tokenSet, {
      state_hash: stateHash,
    });
    const userEntity = await this.findOrCreateUser(profile, {
      state_hash: stateHash,
    });

    await this.adminRepo.update(userEntity.id, { last_access: new Date() });
    this.logGovbr('info', 'Govbr local JWT issued', {
      state_hash: stateHash,
      user_id: userEntity.id,
      origin: statePayload?.origin ?? this.frontendOrigin,
    });

    // Sem dados pessoais no token (ver JwtStrategy.validate).
    const claims: SessionClaims = {
      id: userEntity.id,
      admin: false,
      auth_time: nowInSeconds(),
    };

    const token = await this.jwtService.signAsync(claims);

    return {
      token,
      origin: statePayload?.origin ?? this.frontendOrigin,
    };
  }

  private async verifyState(
    state?: string,
  ): Promise<{ origin?: string } | null> {
    if (!state) {
      throw new GovbrFlowError('invalid_state', 'State não recebido do gov.br');
    }
    try {
      return await this.jwtService.verifyAsync(state, {
        secret: this.stateSecret,
      });
    } catch (err) {
      this.logGovbr('warn', 'Govbr state invalid or expired', {
        state_hash: this.hashForLog(state),
      });
      throw new GovbrFlowError('invalid_state', 'State inválido ou expirado');
    }
  }

  private async exchangeCodeForTokens(
    code: string,
    codeVerifier: string,
    context: GovbrLogDetails = {},
  ): Promise<GovbrTokenResponse> {
    const clientId = this.normalizeGovbrClientId(process.env.GOVBR_CLIENT_ID);
    const clientSecret = process.env.GOVBR_CLIENT_SECRET;
    const basicAuth = process.env.GOVBR_BASIC_AUTH;

    if (!clientId || !clientSecret) {
      throw new BadRequestException(
        'Credenciais do gov.br não configuradas (GOVBR_CLIENT_ID / GOVBR_CLIENT_SECRET).',
      );
    }

    this.logGovbr('info', 'Govbr token exchange started', {
      ...context,
      token_url: this.urlForLog(this.tokenUrl),
      redirect_uri: this.redirectUri,
      client_id: clientId,
      basic_auth_override_configured: Boolean(basicAuth),
      basic_auth_override_used: false,
      has_code_verifier: Boolean(codeVerifier),
    });

    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.redirectUri,
      client_id: clientId,
      client_secret: clientSecret,
      code_verifier: codeVerifier,
    });

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/x-www-form-urlencoded',
      };

      headers.Authorization = this.resolveBasicAuthorization(
        clientId,
        clientSecret,
      );

      const response = await firstValueFrom(
        this.http.post<GovbrTokenResponse>(this.tokenUrl, body.toString(), {
          headers,
        }),
      );
      if (!response.data?.access_token) {
        throw new UnauthorizedException(
          'Não recebemos o access_token do gov.br',
        );
      }
      this.logGovbr('info', 'Govbr token exchange completed', {
        ...context,
        status: response.status,
        has_access_token: Boolean(response.data.access_token),
        has_id_token: Boolean(response.data.id_token),
        token_type: response.data.token_type ?? null,
        expires_in: response.data.expires_in ?? null,
        scope: response.data.scope ?? null,
      });
      return response.data;
    } catch (err: any) {
      const status = err?.response?.status ?? null;
      const data = this.sanitizeTokenErrorResponse(err?.response?.data);
      this.logGovbr('error', 'Govbr token exchange failed', {
        ...context,
        status: status ?? 'n/a',
        token_url: this.urlForLog(this.tokenUrl),
        redirect_uri: this.redirectUri,
        client_id: clientId,
        basic_auth_override_configured: Boolean(basicAuth),
        basic_auth_override_used: false,
        error_name: err?.name ?? null,
        error_message: err?.message ?? null,
        response_body: data,
      });
      throw new UnauthorizedException('Falha ao autenticar no gov.br');
    }
  }

  private async resolveProfile(
    tokenSet: GovbrTokenResponse,
    context: GovbrLogDetails = {},
  ): Promise<GovbrProfile> {
    const decoded = tokenSet.id_token
      ? ((jwt.decode(tokenSet.id_token) as any) ?? {})
      : {};
    let userInfo: any = null;

    if (tokenSet.access_token) {
      try {
        const response = await firstValueFrom(
          this.http.get(this.userinfoUrl, {
            headers: { Authorization: `Bearer ${tokenSet.access_token}` },
          }),
        );
        userInfo = response.data;
        this.logGovbr('info', 'Govbr userinfo loaded', {
          ...context,
          status: response.status,
          userinfo_url: this.urlForLog(this.userinfoUrl),
        });
      } catch (err: any) {
        this.logGovbr(
          'warn',
          'Govbr userinfo failed, falling back to id_token',
          {
            ...context,
            status: err?.response?.status ?? null,
            userinfo_url: this.urlForLog(this.userinfoUrl),
            error_name: err?.name ?? null,
            error_message: err?.message ?? null,
          },
        );
      }
    }

    const data = {
      ...(decoded ?? {}),
      ...(userInfo ?? {}),
    };

    const name =
      this.firstString(data?.name, data?.nome, data?.given_name) ??
      'Usuário gov.br';
    const email = this.normalizeEmail(
      this.firstString(data?.email, data?.preferred_username, data?.mail),
    );
    const socialNumber = this.resolveSocialNumber(data);

    this.logGovbr('info', 'Govbr profile resolved', {
      ...context,
      has_id_token: Boolean(tokenSet.id_token),
      has_userinfo: Boolean(userInfo),
      has_name: Boolean(name),
      has_email: Boolean(email),
      has_social_number: Boolean(socialNumber),
      email_hash: this.hashForLog(email ?? undefined),
      social_number_hash: this.hashForLog(socialNumber ?? undefined),
    });

    return {
      name,
      email,
      social_number: socialNumber,
      raw: { id_token: decoded, userinfo: userInfo },
    };
  }

  /**
   * Localiza ou cria a conta gov.br (position = 'gov.br') pelo CPF. Contas de
   * administrador (e-mail/senha) sao uma identidade separada e nunca sao lidas,
   * vinculadas ou alteradas por este fluxo.
   */
  private async findOrCreateUser(
    profile: GovbrProfile,
    context: GovbrLogDetails = {},
  ): Promise<Administrador> {
    if (!profile.social_number && !profile.email) {
      this.logGovbr('error', 'Govbr profile missing user identifiers', {
        ...context,
        has_email: false,
        has_social_number: false,
      });
      throw new GovbrFlowError(
        'failed',
        'O gov.br não retornou CPF ou e-mail para identificar o usuário.',
      );
    }

    const socialNumber =
      profile.social_number ??
      this.generateSocialNumberFromEmail(profile.email as string);

    const existing = await this.adminRepo.findOne({
      where: { social_number: socialNumber, position: GOVBR_POSITION },
    });

    if (existing) {
      return this.updateGovbrUser(existing, profile, context);
    }

    if (!profile.email) {
      this.logGovbr('error', 'Govbr profile incomplete for user creation', {
        ...context,
        has_email: false,
        has_social_number: Boolean(profile.social_number),
        social_number_hash: this.hashForLog(profile.social_number ?? undefined),
      });
      throw new GovbrFlowError(
        'failed',
        'O gov.br não retornou e-mail suficiente para criar o usuário.',
      );
    }

    // Colisoes com a coluna unica (e-mail ou mesmo texto de CPF em outra conta):
    // erro controlado em vez de falha no save.
    const conflicting = await this.adminRepo.findOne({
      where: [{ email: profile.email }, { social_number: socialNumber }],
    });
    if (conflicting) {
      this.logGovbr('error', 'Govbr identifiers already registered', {
        ...context,
        conflicting_user_id: conflicting.id,
        conflicting_is_govbr: conflicting.position === GOVBR_POSITION,
        email_hash: this.hashForLog(profile.email),
        social_number_hash: this.hashForLog(socialNumber),
      });
      throw new GovbrFlowError(
        'conflict',
        'CPF ou e-mail já cadastrado em outra conta.',
      );
    }

    const newUser = this.adminRepo.create({
      name: profile.name ?? 'Usuário gov.br',
      email: profile.email,
      social_number: socialNumber,
      position: GOVBR_POSITION,
      active: true,
      last_access: new Date(),
    });

    const saved = await this.adminRepo.save(newUser);
    this.logGovbr('info', 'Govbr user created', {
      ...context,
      user_id: saved.id,
      email_hash: this.hashForLog(profile.email),
      social_number_hash: this.hashForLog(profile.social_number ?? undefined),
      social_number_generated_from_email: !profile.social_number,
    });

    await this.claimPendingShares(saved, context);
    return saved;
  }

  private async updateGovbrUser(
    existing: Administrador,
    profile: GovbrProfile,
    context: GovbrLogDetails = {},
  ): Promise<Administrador> {
    // Conta desativada nao e reativada pelo login: bloqueio e decisao administrativa.
    if (existing.active === false) {
      this.logGovbr('warn', 'Govbr inactive user login denied', {
        ...context,
        user_id: existing.id,
      });
      throw new GovbrFlowError(
        'inactive',
        'Usuário inativo na plataforma. Contate um administrador.',
      );
    }

    const patch: Partial<Administrador> = {
      name: profile.name ?? existing.name,
    };

    // gov.br e a fonte do e-mail desta conta; a identidade continua sendo o CPF.
    if (profile.email && profile.email !== existing.email) {
      const emailOwner = await this.adminRepo.findOne({
        where: { email: profile.email },
      });
      if (emailOwner && emailOwner.id !== existing.id) {
        this.logGovbr('error', 'Govbr email belongs to another user', {
          ...context,
          user_id: existing.id,
          conflicting_user_id: emailOwner.id,
          email_hash: this.hashForLog(profile.email),
        });
        throw new GovbrFlowError(
          'conflict',
          'Dados do gov.br conflitantes com cadastro existente.',
        );
      }
      patch.email = profile.email;
    }

    this.logGovbr('info', 'Govbr existing user matched', {
      ...context,
      user_id: existing.id,
      has_email: Boolean(profile.email),
      has_social_number: Boolean(profile.social_number),
      email_hash: this.hashForLog(profile.email ?? undefined),
      social_number_hash: this.hashForLog(profile.social_number ?? undefined),
    });

    await this.adminRepo.update(existing.id, patch);
    const refreshed = await this.adminRepo.findOne({
      where: { id: existing.id },
    });
    const user = refreshed ?? existing;
    await this.claimPendingShares(user, context);
    return user;
  }

  /**
   * Compartilhamentos feitos pelo e-mail desta pessoa antes de ela ter conta passam a
   * ser gravados pelo CPF, para nao dependerem do e-mail atual do gov.br.
   */
  private async claimPendingShares(
    user: Administrador,
    context: GovbrLogDetails = {},
  ) {
    const email = normalizeShareIdentifier(user.email);
    const cpf = normalizeShareIdentifier(user.social_number);
    if (!email || !email.includes('@') || !cpf || cpf === email) return;

    try {
      const result = await this.shareRepo
        .createQueryBuilder()
        .update(ProjectShare)
        .set({ social_number: cpf })
        .where('LOWER(social_number) = :email', { email })
        .andWhere('active = true')
        .execute();
      if (result.affected) {
        this.logGovbr('info', 'Govbr pending shares claimed', {
          ...context,
          user_id: user.id,
          shares: result.affected,
        });
      }
    } catch (err: any) {
      this.logGovbr('warn', 'Govbr pending shares claim failed', {
        ...context,
        user_id: user.id,
        error_message: err?.message ?? null,
      });
    }
  }

  private firstString(...values: unknown[]) {
    for (const value of values) {
      if (typeof value === 'string' && value.trim()) {
        return value.trim();
      }
    }
    return null;
  }

  private normalizeEmail(value?: string | null) {
    if (!value) return null;
    const trimmed = value.trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? trimmed : null;
  }

  private resolveSocialNumber(data: any) {
    const candidates = [
      data?.cpf,
      data?.social_number,
      data?.socialNumber,
      data?.preferred_username,
      data?.sub,
    ];

    for (const candidate of candidates) {
      const formatted = this.formatCpf(candidate);
      if (formatted) return formatted;
    }

    return null;
  }

  private formatCpf(value?: unknown) {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    const digits = String(value).replace(/\D/g, '');
    if (digits.length !== 11) return null;
    return digits.replace(
      /(\d{3})(\d{3})(\d{3})(\d{2})/,
      (_, p1, p2, p3, p4) => `${p1}.${p2}.${p3}-${p4}`,
    );
  }

  private generateSocialNumberFromEmail(email: string) {
    const hash = crypto
      .createHash('sha256')
      .update(email.trim().toLowerCase())
      .digest('hex')
      .slice(0, 8)
      .toUpperCase();
    return `GOVBR-${hash}`;
  }

  private storePkce(state: string, codeVerifier: string) {
    this.cleanupExpiredPkce();
    this.pkceStore.set(state, {
      codeVerifier,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });
  }

  private consumePkce(state?: string) {
    if (!state) {
      throw new GovbrFlowError('invalid_state', 'State não recebido do gov.br');
    }
    this.cleanupExpiredPkce();
    const entry = this.pkceStore.get(state);
    if (!entry || entry.expiresAt < Date.now()) {
      this.pkceStore.delete(state);
      throw new GovbrFlowError(
        'invalid_state',
        'Sessão PKCE não encontrada ou expirada. Inicie o login novamente.',
      );
    }
    this.pkceStore.delete(state);
    return entry.codeVerifier;
  }

  private cleanupExpiredPkce() {
    const now = Date.now();
    for (const [key, value] of this.pkceStore.entries()) {
      if (value.expiresAt < now) {
        this.pkceStore.delete(key);
      }
    }
  }

  private generateCodeVerifier() {
    return this.base64UrlEncode(crypto.randomBytes(32));
  }

  private toCodeChallenge(codeVerifier: string) {
    const hash = crypto.createHash('sha256').update(codeVerifier).digest();
    return this.base64UrlEncode(hash);
  }

  private base64UrlEncode(value: Buffer) {
    return value
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
  }

  private resolveBasicAuthorization(clientId: string, clientSecret: string) {
    const raw = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    return `Basic ${raw}`;
  }

  private normalizeGovbrClientId(value?: string) {
    if (!value) return value;

    const trimmed = value.trim();
    const markdownLink = trimmed.match(/^\[([^\]]+)]\([^)]+\)$/);
    const clientId = markdownLink?.[1]?.trim() || trimmed;

    return clientId.replace(/^https?:\/\//i, '').replace(/\/+$/g, '');
  }

  private sanitizeTokenErrorResponse(data: unknown) {
    if (!data || typeof data !== 'object') return data;
    const clone = { ...(data as Record<string, unknown>) };
    if ('access_token' in clone) clone.access_token = '[redacted]';
    if ('refresh_token' in clone) clone.refresh_token = '[redacted]';
    if ('id_token' in clone) clone.id_token = '[redacted]';
    if ('client_secret' in clone) clone.client_secret = '[redacted]';
    return clone;
  }

  private logGovbr(
    level: 'info' | 'warn' | 'error',
    message: string,
    details: GovbrLogDetails = {},
  ) {
    const payload = {
      _msg: message,
      level,
      component: 'backend-govbr-auth',
      ...details,
    };
    const serialized = JSON.stringify(payload);

    if (level === 'error') {
      console.error(serialized);
      return;
    }

    if (level === 'warn') {
      console.warn(serialized);
      return;
    }

    console.info(serialized);
  }

  private hashForLog(value?: string) {
    if (!value) return null;
    return crypto.createHash('sha256').update(value).digest('hex').slice(0, 12);
  }

  private urlForLog(value?: string) {
    if (!value) return null;
    try {
      const url = new URL(value);
      return `${url.origin}${url.pathname}`;
    } catch {
      return value;
    }
  }
}
