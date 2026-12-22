import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { IsSafeHttpsUrl } from '../../../shared/validators/is-safe-https-url.decorator';
import { isBlankUrl } from '../../../shared/utils/safe-url';

export class LearningResourceDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  text: string;

  // Vazio = recurso sem link; informado, so https seguro (normalizado no service).
  @ValidateIf((_, value) => !isBlankUrl(value))
  @IsString()
  @MaxLength(2048)
  @IsSafeHttpsUrl({ message: 'session.invalid_resource_url' })
  url?: string | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  max_percentage?: number | null;
}

class TriageLevelDto {
  @IsString()
  key: string;

  @IsString()
  label: string;

  @IsNumber()
  min_score: number;

  @IsOptional()
  @IsString()
  next_session_code?: string;
}

class TriageConfigDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TriageLevelDto)
  levels: TriageLevelDto[];
}

export class CreateSessionDto {
  @IsString()
  @MaxLength(120)
  @IsNotEmpty()
  code: string;

  @IsString()
  @MaxLength(200)
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsInt()
  priority: number;

  @IsOptional()
  @IsString()
  ethical_principles?: string | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LearningResourceDto)
  learning_resources?: LearningResourceDto[] | null;

  @IsOptional()
  @IsBoolean()
  active?: boolean = true;

  @IsOptional()
  @IsBoolean()
  is_triage?: boolean = false;

  @IsOptional()
  @IsBoolean()
  is_testing?: boolean = false;

  @IsOptional()
  @IsString()
  next_session_code?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => TriageConfigDto)
  triage_config?: TriageConfigDto | null;

  @IsOptional()
  @IsInt()
  classification_profile_id?: number | null;
}

export { TriageConfigDto, TriageLevelDto };
