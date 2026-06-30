import { IsString, IsOptional, IsArray, ArrayMinSize } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateLocationDto {
  @ApiProperty()
  @IsString()
  name!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  description?: string;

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
}