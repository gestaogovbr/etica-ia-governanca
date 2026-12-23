import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ClassificationLevelService } from './classification-level.service';
import { CreateClassificationLevelDto } from './dto/create-classification-level.dto';
import { UpdateClassificationLevelDto } from './dto/update-classification-level.dto';
import { AdminGuard } from '../auth/admin.guard';
import { InternalServerError, UnauthorizedError } from 'src/shared/config/swagger/responses/errors';
import { ApiBadRequestResponse, ApiBearerAuth, ApiBody, ApiInternalServerErrorResponse, ApiNotFoundResponse, ApiNotModifiedResponse, ApiOkResponse, ApiOperation, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { ClassificacaoDeletedSuccess, ClassificationBadRequestError, ClassificationNotFoundError } from 'src/shared/config/swagger/responses/classification';


@ApiBearerAuth("JWT-auth")
@ApiUnauthorizedResponse(UnauthorizedError)
@ApiInternalServerErrorResponse(InternalServerError)
@UseGuards(AdminGuard)
@Controller('classification-levels')
export class ClassificationLevelController {
  constructor(private readonly service: ClassificationLevelService) { }

  @ApiOperation({ summary: 'Get all classification levels' })
  @Get()
  findAll(
    @Query('profile_id') profileId?: string,
    @Query('profileId') profileIdAlt?: string,
    @Query('include_inactive') includeInactive?: string,
  ) {
    const rawProfileId = profileId ?? profileIdAlt;
    const parsedProfileId = rawProfileId ? Number(rawProfileId) : undefined;
    return this.service.findAll(
      typeof parsedProfileId === 'number' && !Number.isNaN(parsedProfileId)
        ? parsedProfileId
        : undefined,
      includeInactive === 'true' || includeInactive === '1',
    );
  }

  @ApiOperation({ summary: 'List saved versions of a classification level' })
  @ApiNotFoundResponse(ClassificationNotFoundError)
  @Get(':id/versions')
  listVersions(@Param('id', ParseIntPipe) id: number) {
    return this.service.listVersions(id);
  }

  @ApiOperation({ summary: 'Create a new classification level' })
  @Post()
  create(@Body() dto: CreateClassificationLevelDto) {
    return this.service.create(dto);
  }

  @ApiOperation({ summary: 'Update a classification level by its ID' })
  @ApiBody({ type: CreateClassificationLevelDto })
  @ApiBadRequestResponse(ClassificationBadRequestError)
  @ApiNotFoundResponse(ClassificationNotFoundError)
  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateClassificationLevelDto,
  ) {
    return this.service.update(id, dto);
  }

  @ApiOperation({ summary: 'Deactivate (soft delete) a classification level by its ID' })
  @ApiOkResponse(ClassificacaoDeletedSuccess)
  @ApiNotFoundResponse(ClassificationNotFoundError)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
