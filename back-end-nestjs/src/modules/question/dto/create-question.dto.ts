import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  MaxLength,
  IsString,
} from 'class-validator';

// Sem valores iniciais: o banco aplica os padroes na criacao e um PUT parcial
// (PartialType) nao pode redefinir campos ausentes (is_critical, order, active).
export class CreateQuestionDto {
  @IsNumber({}, { message: 'common.fieldsNotNull' })
  session_id: number;

  @IsString({ message: 'common.fieldsNotNull' })
  @MaxLength(120)
  @IsNotEmpty({ message: 'common.fieldsNotNull' })
  code: string;

  @IsString()
  @IsNotEmpty({ message: 'common.fieldsNotNull' })
  text: string;

  @IsString()
  @IsNotEmpty({ message: 'common.fieldsNotNull' })
  type: string;

  @IsNumber()
  weights: number;

  @IsOptional()
  @IsNumber()
  order?: number;

  @IsOptional()
  options?: any;

  @IsOptional()
  actors?: any;

  @IsString()
  @IsOptional()
  conditional_value?: string;

  @IsString()
  @IsOptional()
  conditional_field?: string;

  @IsOptional()
  @IsBoolean()
  is_critical?: boolean;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
