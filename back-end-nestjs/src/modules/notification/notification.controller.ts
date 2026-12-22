import { Body, Controller, Get, HttpCode, Post, Query, Req } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiInternalServerErrorResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsInt } from 'class-validator';
import { InternalServerError, UnauthorizedError } from 'src/shared/config/swagger/responses/errors';
import { NotificationService } from './notification.service';
import { AuditSkip } from '../../common/decorators/audit.decorators';

export class MarkNotificationsSeenDto {
  @IsArray()
  @ArrayMaxSize(100)
  @IsInt({ each: true })
  ids: number[];
}

@ApiBearerAuth('JWT-auth')
@ApiUnauthorizedResponse(UnauthorizedError)
@ApiInternalServerErrorResponse(InternalServerError)
@Controller('notifications')
export class NotificationController {
  constructor(private readonly service: NotificationService) {}

  @ApiOperation({ summary: 'Number of unseen notifications of the current user' })
  @Get('unseen-count')
  unseenCount(@Req() req: any) {
    return this.service.unseenCount(req.user);
  }

  @ApiOperation({ summary: 'Latest notifications of the current user (up to 30), newest first' })
  @Get()
  list(@Query('limit') limit: string | undefined, @Req() req: any) {
    return this.service.list(req.user, Number(limit));
  }

  @ApiOperation({ summary: 'Mark notifications of the current user as seen' })
  // Marcar como vista não é alteração de negócio: sem registro de auditoria.
  @AuditSkip()
  @HttpCode(200)
  @Post('seen')
  seen(@Body() dto: MarkNotificationsSeenDto, @Req() req: any) {
    return this.service.markSeen(req.user, dto.ids);
  }
}
