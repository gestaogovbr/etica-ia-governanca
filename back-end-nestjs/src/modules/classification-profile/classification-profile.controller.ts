import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AdminGuard } from '../auth/admin.guard';
import { ClassificationProfileService } from './classification-profile.service';
import { CreateClassificationProfileDto } from './dto/create-classification-profile.dto';
import { UpdateClassificationProfileDto } from './dto/update-classification-profile.dto';

@ApiBearerAuth('JWT-auth')
@UseGuards(AdminGuard)
@Controller('classification-profiles')
export class ClassificationProfileController {
  constructor(private readonly service: ClassificationProfileService) {}

  @ApiOperation({ summary: 'Get all active classification profiles' })
  @Get()
  findAll() {
    return this.service.findAll();
  }

  @ApiOperation({ summary: 'Create a classification profile' })
  @Post()
  create(@Body() dto: CreateClassificationProfileDto) {
    return this.service.create(dto);
  }

  @ApiOperation({ summary: 'Update a classification profile' })
  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateClassificationProfileDto,
  ) {
    return this.service.update(id, dto);
  }

  @ApiOperation({ summary: 'Deactivate a classification profile' })
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
