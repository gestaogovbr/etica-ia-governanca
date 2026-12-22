import { Controller, Get, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { GovbrCallbackDto } from './dto/govbr-callback.dto';
import { GovbrService } from './govbr.service';
import { ApiInternalServerErrorResponse } from '@nestjs/swagger';
import { InternalServerError } from 'src/shared/config/swagger/responses/errors';
import { Public } from '../auth/public.decorator';

/**
 * Login Unico gov.br por redirecionamento (roteiro oficial): a SPA navega para
 * /govbr/authorize; o gov.br devolve o code ao callback; o backend conclui o fluxo e
 * redireciona para a SPA. Nenhuma resposta aqui e HTML.
 */
@Public()
@ApiInternalServerErrorResponse(InternalServerError)
@Controller()
export class GovbrController {
  constructor(private readonly service: GovbrService) {}

  @Get('govbr/authorize')
  async authorize(@Req() req: Request, @Res() res: Response) {
    const origin = this.service.requestOrigin(req);
    try {
      const url = await this.service.buildAuthorizeUrl(origin);
      return res.redirect(url);
    } catch (err: unknown) {
      return res.redirect(
        this.service.errorRedirectUrl(origin, this.service.classifyError(err)),
      );
    }
  }

  @Get('govbr/callback')
  async callbackLegacy(
    @Query() query: GovbrCallbackDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    return this.handleCallback(query, req, res);
  }

  @Get('retornoWebHook')
  async callback(
    @Query() query: GovbrCallbackDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    return this.handleCallback(query, req, res);
  }

  private async handleCallback(
    query: GovbrCallbackDto,
    req: Request,
    res: Response,
  ) {
    const requestOrigin = this.service.requestOrigin(req);

    if (query.error) {
      const code = query.error === 'access_denied' ? 'cancelled' : 'failed';
      return res.redirect(this.service.errorRedirectUrl(requestOrigin, code));
    }

    try {
      const result = await this.service.handleCallback(query.code, query.state);
      // origin do state verificado (assinado na autorizacao).
      return res.redirect(
        this.service.successRedirectUrl(result.origin, result.token),
      );
    } catch (err: unknown) {
      return res.redirect(
        this.service.errorRedirectUrl(
          requestOrigin,
          this.service.classifyError(err),
        ),
      );
    }
  }
}
