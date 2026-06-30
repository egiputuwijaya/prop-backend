import { IsString, IsOptional, IsNumber, Min, MaxLength } from 'class-validator';

import { Type } from 'class-transformer';

export class UpdateKioskApplicationDto {
  // ================= STEP 1 =================

  @IsOptional()
  @IsString()
  categoryId?: string;

  // ================= STEP 2 =================

  @IsOptional()
  @IsString()
  kioskId?: string;

  // ================= STEP 3: INFO USAHA =================

  @IsOptional()
  @IsString()
  businessName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300, {
    message: 'Deskripsi usaha maksimal 300 karakter',
  })
  businessDescription?: string;

  @IsOptional()
  @IsString()
  products?: string;

  @IsOptional()
  @IsString()
  openHour?: string;

  @IsOptional()
  @IsString()
  closeHour?: string;

  // ================= SOCIAL MEDIA =================

  @IsOptional()
  @IsString()
  instagram?: string;

  @IsOptional()
  @IsString()
  facebook?: string;

  @IsOptional()
  @IsString()
  tiktok?: string;

  // ================= RENTAL =================

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  priceMonthly?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  areaSqm?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  contractMinMonths?: number;

  @IsOptional()
  @IsString()
  facilities?: string;

  // ================= STEP 4 =================

  @IsOptional()
  @IsString()
  logoUrl?: string;
}
