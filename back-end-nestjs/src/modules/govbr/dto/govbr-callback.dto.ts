import { IsOptional, Matches } from 'class-validator';

// Parametros do retorno OAuth2/OIDC do gov.br. Formatos estritos: qualquer caractere
// fora do esperado e rejeitado com 400 antes de chegar ao fluxo.
export class GovbrCallbackDto {
  @IsOptional()
  @Matches(/^[A-Za-z0-9._~-]{1,2048}$/)
  code?: string;

  @IsOptional()
  @Matches(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/)
  state?: string;

  @IsOptional()
  @Matches(/^[a-z_]{1,64}$/)
  error?: string;

  @IsOptional()
  @Matches(/^[\p{L}\p{N} .,:;()'_-]{0,512}$/u)
  error_description?: string;
}
