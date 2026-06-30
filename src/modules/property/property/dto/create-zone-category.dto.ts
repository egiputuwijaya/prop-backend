import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateZoneCategoryDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;
}
