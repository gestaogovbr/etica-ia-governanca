import {
  IsArray,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class CreateResponseAnswerDto {
  @IsNumber()
  question_id: number;

  @IsOptional()
  value?: any;

  // Versao da questao exibida ao usuario (rascunho retomado pode estar numa versao anterior).
  @IsOptional()
  @IsInt()
  question_version?: number;
}

class CreateSessionScoreDto {
  @IsNumber()
  session_id: number;

  @IsOptional()
  @IsString()
  session_code?: string;

  @IsOptional()
  @IsString()
  session_name?: string;

  @IsNumber()
  score: number;

  @IsOptional()
  @IsString()
  level?: string;

  @IsOptional()
  meta?: any;
}

export class CreateResponseDto {
  @IsNumber()
  project_id: number;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsNumber()
  response_id?: number;

  // Sem @ArrayNotEmpty: uma secao pode nao ter questoes para o ator atual, entao o
  // "Avancar"/"Salvar e continuar depois" envia answers vazio apenas para avancar/atualizar
  // o rascunho (com response_id). A exigencia de >= 1 resposta fica so na criacao (service).
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateResponseAnswerDto)
  answers: CreateResponseAnswerDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateSessionScoreDto)
  session_scores?: CreateSessionScoreDto[];

  @IsOptional()
  @IsObject()
  meta?: Record<string, any>;
}
