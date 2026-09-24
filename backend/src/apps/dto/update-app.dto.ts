import { IsEnum, IsOptional, IsString } from 'class-validator';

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
}
