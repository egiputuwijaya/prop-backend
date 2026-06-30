import {
  IsNumber,
  Min,
  Max,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateReviewDto {
  // ==============================
  // RATING (WAJIB)
  // ==============================
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @Min(0)
  @Max(5)
  rating!: number;

  // ==============================
  // COMMENT (OPTIONAL)
  // ==============================
  @IsOptional()
  @IsString()
  @MaxLength(300)
  comment?: string;
}
