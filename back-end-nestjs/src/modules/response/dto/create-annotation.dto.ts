import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { IsSafeHttpsUrl } from '../../../shared/validators/is-safe-https-url.decorator';

export const ANNOTATION_TEXT_MAX = 4000;
export const ANNOTATION_LINKS_MAX = 10;
export const ANNOTATION_LINK_LABEL_MAX = 200;
export const ANNOTATION_MENTIONS_MAX = 20;

export class AnnotationLinkDto {
  @IsOptional()
  @IsString()
  @MaxLength(ANNOTATION_LINK_LABEL_MAX)
  label?: string | null;

  @IsString({ message: 'annotation.invalid_url' })
  @IsSafeHttpsUrl({ message: 'annotation.invalid_url' })
  url: string;
}

export class CreateAnnotationDto {
  @IsInt()
  question_id: number;

  @IsInt({ message: 'annotation.invalid_version' })
  @Min(1, { message: 'annotation.invalid_version' })
  question_version: number;

  @IsOptional()
  @IsInt({ message: 'annotation.invalid_parent' })
  parent_id?: number | null;

  // Limite exato (4000, depois de normalizar quebras de linha) é conferido no service.
  @IsOptional()
  @IsString()
  @MaxLength(ANNOTATION_TEXT_MAX * 2, { message: 'annotation.text_too_long' })
  text?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(ANNOTATION_LINKS_MAX, { message: 'annotation.too_many_links' })
  @ValidateNested({ each: true })
  @Type(() => AnnotationLinkDto)
  links?: AnnotationLinkDto[];

  // Ids de quem é citado; cada "@Nome" precisa estar no texto.
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(ANNOTATION_MENTIONS_MAX, { message: 'annotation.invalid_mention' })
  @IsInt({ each: true, message: 'annotation.invalid_mention' })
  mentions?: number[];
}
