import {
  IsOptional,
  IsString,
  Length,
  Matches,
  IsArray,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class UpdateMyKioskDto {
  @IsOptional()
  @Transform(({ value }) => value?.trim())
  @IsString()
  @Length(3, 150)
  businessName?: string;

  @IsOptional()
  @Transform(({ value }) => value?.trim())
  @IsString()
  @Length(5, 500)
  description?: string;

  @IsOptional()
  @Transform(({ value }) => value?.trim())
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
  openTime?: string;

  @IsOptional()
  @Transform(({ value }) => value?.trim())
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
  closeTime?: string;

  @IsOptional()
  @Transform(({ value }) => value?.trim())
  @IsString()
  products?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  facebook?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  instagram?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  tiktok?: string;

  @IsOptional()
  @IsString()
  logoUrl?: string;

  @IsOptional()
  @IsArray()
  productPhotos?: string[];

  @IsOptional()
  @Transform(({ value }) => value?.trim())
  @IsString()
  displayName?: string;
}
