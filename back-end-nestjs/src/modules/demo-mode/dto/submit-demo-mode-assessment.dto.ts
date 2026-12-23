import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class DemoModeAnswerDto {
  @IsInt()
  question_id: number;

  @IsOptional()
  value?: any;

  @IsOptional()
  @IsInt()
  question_version?: number;
}

export class SubmitDemoModeAssessmentDto {
  @IsUUID()
  visit_id: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  session_code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  next_session_code?: string;

  @IsOptional()
  @IsBoolean()
  finished?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  completed_session_codes?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(120)
  track_code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  triage_level?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  final_level?: string;

  @IsOptional()
  @IsInt()
  classification_profile_id?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DemoModeAnswerDto)
  answers: DemoModeAnswerDto[];
}
