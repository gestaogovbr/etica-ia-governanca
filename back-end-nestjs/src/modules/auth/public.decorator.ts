import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Marca uma rota como anonima. Todas as demais exigem JWT valido (JwtAuthGuard e
 * registrado como APP_GUARD em app.module.ts), entao um controller novo nasce protegido.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
