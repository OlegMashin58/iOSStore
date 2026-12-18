import { Transform } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { LegacyAppCategory } from '../entities/app.entity.js';

export class AppDetailsDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  alternateName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10000)
  descriptionMarkdown?: string | null;

  @IsOptional()
  @IsEnum(LegacyAppCategory)
  category?: LegacyAppCategory;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? (value ? value.split(',') : []) : value,
  )
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  categoryIds?: string[];
}
