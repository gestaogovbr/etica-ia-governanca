import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { MetricsQueryDto } from './metrics-query.dto';

export class ListAssessmentsQueryDto extends MetricsQueryDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  offset?: number;
}
