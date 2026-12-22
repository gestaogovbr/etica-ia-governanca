import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateClassificationProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  profile_key?: string;

  @IsString()
  @MaxLength(120)
  name: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
