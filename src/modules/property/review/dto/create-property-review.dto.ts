import {
  IsNumber,
  Min,
  Max,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class CreatePropertyReviewDto {
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @Min(0)
  @Max(5)
  rating!: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  comment?: string;
}
