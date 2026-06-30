import { IsString, Length, IsOptional, IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';

export class RequestDeleteDto {
  @IsBoolean()
  agree!: boolean;

  @IsString()
  @Length(3, 100)
  @Transform(({ value }) => value?.trim())
  confirmName!: string;

  @IsOptional()
  @IsString()
  @Length(5, 300)
  @Transform(({ value }) => value?.trim())
  reason?: string;
}
