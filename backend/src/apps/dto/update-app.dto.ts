import { IsEnum, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import { AppCategory } from '../entities/app.entity.js';

export class UpdateAppDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(AppCategory)
  category?: AppCategory;

  @IsOptional()
  @IsString()
  price?: string;

  @IsOptional()
  @IsString()
  s3Key?: string;

  @IsOptional()
  @IsString()
  bundleIdentifier?: string;

  @IsOptional()
  @IsString()
  bundleVersion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  appVersion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  @Matches(/^(?:\d+(?:\.\d+){0,2})?$/)
  minimumIosVersion?: string;
}
