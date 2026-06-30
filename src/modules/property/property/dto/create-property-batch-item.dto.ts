
import { IsString, IsArray, ArrayMinSize } from 'class-validator';

export class CreatePropertyBatchItemDto {
  @IsString()
  name!: string;

  @IsArray()
  @ArrayMinSize(4)
  coordinates!: number[][];
}
