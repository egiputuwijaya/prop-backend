import { IsInt, IsObject, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateOwnerPropertyDto {
  // { HOURLY: 50000, DAILY: 300000, MONTHLY: 2500000, YEARLY: 25000000 }
  @IsOptional()
  @IsObject()
  rentalPrices?: Record<string, number>;

  // Jumlah unit yang tersedia untuk disewakan
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  totalUnits?: number;

  @IsOptional()
  description?: string;

  @IsOptional()
  facilities?: string;

  @IsOptional()
  highlights?: { category: string; caption: string }[];
}
