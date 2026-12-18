import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import { AppDetailsDto } from './app-details.dto.js';

export class CreateAppDto extends AppDetailsDto {
  @IsString()
  @Matches(/\S/)
  name: string;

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
