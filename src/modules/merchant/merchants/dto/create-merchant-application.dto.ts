import {
  IsString,
  IsDateString,
  IsOptional,
  Length,
  Matches,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateMerchantApplicationDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.replace(/\s/g, '') : value,
  )
  @IsString()
  @Length(16, 16, { message: 'NIK must be exactly 16 digits' })
  @Matches(/^\d+$/, { message: 'NIK must be numeric' })
  nik!: string;

  @IsString()
  birthPlace!: string;

  @IsDateString()
  birthDate!: string;

  @IsString()
  address!: string;

  @IsOptional()
  @IsString()
  ktpPhotoUrl!: string;

  @IsOptional()
  @IsString()
  nibNumber?: string;

  @IsOptional()
  @IsString()
  nibPhotoUrl?: string;

  @IsString()
  captchaToken!: string;
}
