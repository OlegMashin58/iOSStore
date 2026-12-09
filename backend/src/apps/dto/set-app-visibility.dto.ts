import { IsBoolean } from 'class-validator';

export class SetAppVisibilityDto {
  @IsBoolean()
  isVisible: boolean;
}
