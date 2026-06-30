import {
  IsString,
  IsArray,
  ArrayMinSize,
  IsUUID,
  ArrayNotEmpty,
  Matches,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateZoneDto {
  @ApiProperty()
  @IsString()
  name!: string;

  // 🔥 TAMBAHAN PENTING
  @ApiProperty({
    example: 'A',
    description: 'Kode zona (1-3 huruf kapital, unik)',
  })
  @IsString()
  @Matches(/^[A-Z]{1,3}$/, {
    message: 'Code must be 1-3 uppercase letters',
  })
  code!: string;

  @ApiProperty()
  @IsString()
  description!: string;

  @ApiProperty()
  @IsUUID()
  locationId!: string;

  @ApiProperty({
    example: [
      [100.1, 0.1],
      [100.2, 0.1],
      [100.2, 0.2],
      [100.1, 0.2],
      [100.1, 0.1],
    ],
  })
  @IsArray()
  @ArrayMinSize(4)
  coordinates!: number[][];

  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('all', { each: true })
  categoryIds!: string[];
}
