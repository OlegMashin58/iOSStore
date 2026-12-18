import {
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

import { AppDetailsDto } from './app-details.dto.js';

export class UpdateAppDto extends AppDetailsDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/\S/)
  name?: string;

  @IsOptional()
  @IsIn(['true'])
  removeSecondaryIcon?: 'true';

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
