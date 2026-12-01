import { IsEnum, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import { AppCategory } from '../entities/app.entity.js';

export class CreateAppDto {
  @IsString()
  name: string;

  @IsEnum(AppCategory)
  category: AppCategory;

  @IsString()
  price: string;

  @IsString()
  s3Key: string;

  @IsString()
  bundleIdentifier: string;

  @IsString()
  bundleVersion: string;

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
