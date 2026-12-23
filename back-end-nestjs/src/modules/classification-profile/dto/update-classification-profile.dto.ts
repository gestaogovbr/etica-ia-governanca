import { PartialType } from '@nestjs/mapped-types';
import { CreateClassificationProfileDto } from './create-classification-profile.dto';

export class UpdateClassificationProfileDto extends PartialType(
  CreateClassificationProfileDto,
) {}
