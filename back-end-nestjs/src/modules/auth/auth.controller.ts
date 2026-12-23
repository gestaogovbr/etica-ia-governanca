import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { Public } from './public.decorator';
import { ApiBearerAuth, ApiCreatedResponse, ApiInternalServerErrorResponse, ApiOkResponse, ApiOperation, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { LoginProfileSuccess, LoginSuccess } from 'src/shared/config/swagger/responses/general';
import { InternalServerError, UnauthorizedError, UnauthorizedWithMessageError } from 'src/shared/config/swagger/responses/errors';

@Controller('auth')
@ApiInternalServerErrorResponse(InternalServerError)
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @ApiOperation({ summary: 'User login with email and password' })
  @Public()
  @Post('login')
  @ApiCreatedResponse(LoginSuccess)
  @ApiUnauthorizedResponse(UnauthorizedWithMessageError)
  login(@Body() dto: LoginDto, @Req() req: any) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    return this.authService.login(dto, req);
  }

  // exemplo de rota protegida
  @ApiOperation({ summary: 'Get the profile of the logged-in user' })
  @Get('login')
  @ApiBearerAuth("JWT-auth")
  @ApiUnauthorizedResponse(UnauthorizedError)
  @ApiOkResponse(LoginProfileSuccess)
  async me(@Req() req: any) {
    // req.user vem do validate() da strategy (dados do banco). Nao expoe claims internos.
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const { exp, auth_time, ...user } = req.user ?? {};
    const renewed = await this.authService.renewIfNeeded(req.user);
    return {
      ...user,
      expires_at: renewed
        ? renewed.expiresAt
        : exp
          ? new Date(Number(exp) * 1000).toISOString()
          : null,
      ...(renewed ? { token: renewed.token } : {}),
    };
  }
}



