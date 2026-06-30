import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UpdateZoneCategoryDto {
  @ApiPropertyOptional({
    example: 'Food & Beverage Premium',
    description: 'Nama kategori zona (harus unik)',
  })
  @IsOptional()
  @IsString()
  name?: string;
}
