import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * Dois limites no endpoint publico:
 *   perIp  - por cliente, usando x-forwarded-for (req.ip seria o IP do ingress).
 *            Folgado de proposito: orgaos saem por NAT, muitos usuarios no mesmo IP.
 *   total  - teto do endpoint inteiro, que nenhum cliente contorna trocando de IP.
 */
@Injectable()
export class DemoModeThrottlerGuard extends ThrottlerGuard {
  protected getTracker(req: Record<string, any>): Promise<string> {
    const header =
      req.headers?.['x-forwarded-for'] ?? req.headers?.['x-real-ip'];
    const forwarded = Array.isArray(header)
      ? header[0]
      : typeof header === 'string'
        ? header.split(',')[0]?.trim()
        : undefined;
    return Promise.resolve(forwarded || req.ip || 'unknown');
  }

  protected generateKey(
    context: ExecutionContext,
    suffix: string,
    name: string,
  ): string {
    return name === 'total' ? 'demo-mode:total' : `demo-mode:${name}:${suffix}`;
  }
}
