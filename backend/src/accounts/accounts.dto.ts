import { IsString, Matches, MaxLength, ValidateIf } from 'class-validator';

export class UpdateAccountDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(100)
  name: string;

  @IsString()
  @Matches(/\S/)
  @MaxLength(320)
  login: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/\S/)
  @MaxLength(512)
  password?: string;
}

export class ReadLinkDto {
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{40,512}$/)
  token: string;
}
