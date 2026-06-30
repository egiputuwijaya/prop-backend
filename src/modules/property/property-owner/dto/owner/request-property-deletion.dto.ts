import { IsBoolean, IsString, Length } from 'class-validator';
import { Transform } from 'class-transformer';

export class RequestPropertyDeletionDto {
  @IsBoolean()
  agree!: boolean;

  @IsString()
  @Length(1, 150)
  @Transform(({ value }) => value?.trim())
  confirmName!: string;

  @IsString()
  @Length(5, 300)
  @Transform(({ value }) => value?.trim())
  reason!: string;
}
