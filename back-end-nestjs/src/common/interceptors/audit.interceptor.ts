/* eslint-disable @typescript-eslint/no-misused-promises */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { LogsService } from '../../modules/logs/logs.service';
import { Address4, Address6 } from 'ip-address';
import {
  AUDIT_REDACT_KEY,
  AUDIT_SKIP_KEY,
} from '../decorators/audit.decorators';

// Limite do body gravado em `detail.request.body` (bodies de PUT /responses sao grandes).
const MAX_BODY_BYTES = 16 * 1024;
// Chaves de dados pessoais mascaradas apenas nos bodies do modulo admin (nome/e-mail de
// pessoa). Em outros modulos `name` e nome de projeto/secao/ator e faz parte da auditoria.
const ADMIN_PERSONAL_KEYS = new Set(['name', 'email']);

// Função robusta pra extrair IP real
function resolveIp(req: any): string | null {
  const header = req.headers['x-forwarded-for'] || req.headers['x-real-ip'];

  const rawIp = Array.isArray(header)
    ? header[0]
    : header?.split(',')[0]?.trim() || req.ip || req.connection?.remoteAddress;

  if (!rawIp) return null;

  try {
    if (Address4.isValid(rawIp)) {
      return new Address4(rawIp).correctForm();
    } else if (Address6.isValid(rawIp)) {
      const addr6 = new Address6(rawIp);
      return addr6.is4() ? addr6.to4().correctForm() : addr6.correctForm();
    }
  } catch {
    /* ignore */
  }
  return rawIp;
}

function maskKeys(value: any, keys: Set<string>): any {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((item) => maskKeys(item, keys));
  return Object.entries(value).reduce<Record<string, any>>(
    (acc, [key, item]) => {
      acc[key] = keys.has(key.toLowerCase())
        ? 'DADO SENSIVEL'
        : maskKeys(item, keys);
      return acc;
    },
    {},
  );
}

// Conteudo livre que nao deve ser reproduzido no log (ex.: texto e links de anotacoes):
// texto vira "[omitido]" e listas viram { omitted, count }. So chaves do nivel raiz.
function redactKeys(body: any, keys: string[] | undefined) {
  if (!keys?.length || !body || typeof body !== 'object' || Array.isArray(body)) {
    return body;
  }
  const copy: Record<string, any> = { ...body };
  for (const key of keys) {
    if (!(key in copy)) continue;
    const value = copy[key];
    copy[key] = Array.isArray(value)
      ? { omitted: true, count: value.length }
      : '[omitido]';
  }
  return copy;
}

function capBody(body: any) {
  if (body === undefined || body === null) return body;
  const serialized = JSON.stringify(body);
  const bytes = Buffer.byteLength(serialized ?? '', 'utf8');
  return bytes > MAX_BODY_BYTES ? { _truncated: true, bytes } : body;
}

// Modulo = primeiro segmento da rota (sem query string e sem o prefixo /api), gravado como
// esta: projects, responses, results, classification-levels, sessions, questions, admin, auth...
function moduleFromRoute(route: string): string {
  const path = (route || '').split('?')[0];
  const segments = path.split('/').filter(Boolean);
  if (segments[0] === 'api') segments.shift();
  return segments[0] || 'unknown';
}

// Registro afetado = ultimo parametro da rota; em sub-recursos (/projects/:id/shares/:shareId)
// e o sub-recurso. O registro-pai fica em detail.request.params.
function recordIdFromParams(params: any): string | null {
  const values = Object.values(params ?? {}).filter(
    (value) => value !== undefined && value !== null && value !== '',
  );
  return values.length ? String(values[values.length - 1]) : null;
}

// Resumo da resposta: id do registro afetado e chaves presentes. O conteudo completo
// (que em /admin inclui dados pessoais) nao e persistido no log.
function summarizeResponse(response: any) {
  if (!response || typeof response !== 'object') return undefined;
  const id = response?.id ?? response?.user?.id ?? null;
  return {
    id: id === null || id === undefined ? null : String(id),
    keys: Array.isArray(response)
      ? ['[array]', String(response.length)]
      : Object.keys(response).slice(0, 30),
  };
}

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(
    private readonly logs: LogsService,
    private readonly reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const req = ctx.getRequest();
    const method = (req.method || '').toUpperCase();
    const route: string = req.originalUrl || req.url || '';
    const ip = resolveIp(req);
    const userAgent = req.headers['user-agent'] || 'unknown';

    const isMutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
    const isLogin = route.includes('/auth/login') && method === 'POST';
    if (!isMutating && !isLogin) return next.handle();

    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(AUDIT_SKIP_KEY, targets)) {
      return next.handle();
    }
    const redacted = this.reflector.getAllAndOverride<string[]>(AUDIT_REDACT_KEY, targets);

    const moduleGuess = moduleFromRoute(route);

    const action = isLogin
      ? 'login'
      : method === 'POST'
        ? 'create'
        : method === 'PUT' || method === 'PATCH'
          ? 'update'
          : method === 'DELETE'
            ? 'delete'
            : 'other';

    const user = req.user || {};
    const base = {
      user_id: user?.id ?? null,
      user_email: user?.email ?? null,
      ip,
      action: action as any,
      module: moduleGuess,
      route,
      method,
    };

    const rawBody = redactKeys(req.body || {}, redacted);
    const body = capBody(
      moduleGuess === 'admin' ? maskKeys(rawBody, ADMIN_PERSONAL_KEYS) : rawBody,
    );
    const recordId = recordIdFromParams(req.params);
    const params =
      req.params && Object.keys(req.params).length ? { ...req.params } : undefined;

    return next.handle().pipe(
      tap(async (response) => {
        const summary = summarizeResponse(response);

        await this.logs.write({
          ...base,
          status: 'SUCCESS',
          record_id: summary?.id || recordId,
          user_agent: userAgent,
          detail: {
            user_agent: userAgent,
            request: { params, body },
            response: isLogin ? undefined : summary,
          },
        });
      }),
      catchError((err) => {
        const status: number | undefined =
          typeof err?.getStatus === 'function' ? err.getStatus() : err?.status;
        // Stack trace fica no log da aplicacao (5xx / erros nao-HTTP), nunca no banco.
        if (!status || status >= 500) {
          this.logger.error(
            `${method} ${route} falhou: ${err?.message ?? 'erro desconhecido'}`,
            err?.stack,
          );
        }

        void this.logs.write({
          ...base,
          status: 'ERROR',
          record_id: recordId,
          user_agent: userAgent,
          detail: {
            user_agent: userAgent,
            request: { params, body },
            error: {
              name: err?.name,
              message: err?.message,
              status: status ?? null,
            },
          },
        });
        return throwError(() => err);
      }),
    );
  }
}
