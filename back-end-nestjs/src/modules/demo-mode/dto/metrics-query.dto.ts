import { IsISO8601, IsOptional, IsString, MaxLength } from 'class-validator';

export class MetricsQueryDto {
  /** Inicio do periodo (YYYY-MM-DD ou ISO completo), pela data de inicio da visita. */
  @IsOptional()
  @IsISO8601()
  from?: string;

  /** Fim do periodo. Data sem hora inclui o dia inteiro. */
  @IsOptional()
  @IsISO8601()
  to?: string;

  /** Trilha (ex.: B_ETICA, M_EQUIDADE, A_EQUIDADE). */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  track_code?: string;

  /** IN_PROGRESS ou FINISHED. */
  @IsOptional()
  @IsString()
  @MaxLength(20)
  status?: string;
}
