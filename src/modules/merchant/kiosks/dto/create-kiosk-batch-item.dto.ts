
import { IsString, IsArray, ArrayMinSize } from 'class-validator';

export class CreateKioskBatchItemDto {
  @IsString()
  name!: string;

  @IsArray()
  @ArrayMinSize(4)
  coordinates!: number[][];
}
