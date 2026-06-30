import { Type } from 'class-transformer';

import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class GlobalSearchDto {
  // =========================================
  // SEARCH KEYWORD
  // =========================================
  @IsOptional()
  @IsString()
  q?: string;

  // =========================================
  // FILTER BY ZONE
  // =========================================
  @IsOptional()
  @IsString()
  zone?: string;

  // =========================================
  // FILTER MINIMUM RATING
  // =========================================
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  minRating?: number;

  // =========================================
  // SORTING
  // =========================================
  @IsOptional()
  @IsIn(['latest', 'oldest', 'top-rated', 'most-reviewed', 'a-z', 'z-a'])
  sort?: 'latest' | 'oldest' | 'top-rated' | 'most-reviewed' | 'a-z' | 'z-a';

  // =========================================
  // PAGINATION - PAGE
  // =========================================
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  // =========================================
  // PAGINATION - LIMIT
  // =========================================
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number = 10;
}
