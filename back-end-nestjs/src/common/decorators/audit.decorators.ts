import { SetMetadata } from '@nestjs/common';

export const AUDIT_REDACT_KEY = 'audit:redact';
export const AUDIT_SKIP_KEY = 'audit:skip';

/**
 * Chaves do body que o AuditInterceptor não reproduz no log (sucesso e erro): texto vira
 * "[omitido]" e listas viram { omitted: true, count }.
 */
export const AuditRedact = (keys: string[]) => SetMetadata(AUDIT_REDACT_KEY, keys);

/** Rota sem registro de auditoria (ações que não alteram dados de negócio). */
export const AuditSkip = () => SetMetadata(AUDIT_SKIP_KEY, true);
