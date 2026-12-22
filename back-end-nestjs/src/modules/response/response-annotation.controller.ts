import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiInternalServerErrorResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { InternalServerError, UnauthorizedError } from 'src/shared/config/swagger/responses/errors';
import { ResponseAnnotationService } from './response-annotation.service';
import { CreateAnnotationDto } from './dto/create-annotation.dto';
import { AuditRedact } from '../../common/decorators/audit.decorators';

@ApiBearerAuth('JWT-auth')
@ApiUnauthorizedResponse(UnauthorizedError)
@ApiInternalServerErrorResponse(InternalServerError)
@Controller('responses/:responseId/annotations')
export class ResponseAnnotationController {
  constructor(private readonly service: ResponseAnnotationService) {}

  @ApiOperation({
    summary:
      'List the annotations (threads, open and resolved) of a response, with the permissions of the current user',
  })
  @Get()
  list(@Param('responseId', ParseIntPipe) responseId: number, @Req() req: any) {
    return this.service.list(responseId, req.user);
  }

  @ApiOperation({
    summary: 'Register an annotation (new thread, or a reply with parent_id); annotations are immutable',
  })
  // O texto e os links da anotação não vão para o log de auditoria.
  @AuditRedact(['text', 'links'])
  @Post()
  create(
    @Param('responseId', ParseIntPipe) responseId: number,
    @Body() dto: CreateAnnotationDto,
    @Req() req: any,
  ) {
    return this.service.create(responseId, dto, req.user);
  }

  @ApiOperation({ summary: 'Resolve a whole thread (root annotation only); cannot be undone' })
  @HttpCode(200)
  @Post(':id/resolve')
  resolve(
    @Param('responseId', ParseIntPipe) responseId: number,
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
  ) {
    return this.service.resolve(responseId, id, req.user);
  }
}
