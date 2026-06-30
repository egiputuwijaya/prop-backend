import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class UploadProductPhotoDto {
  @IsUUID()
  kioskApplicationId!: string;

  @IsString()
  @IsNotEmpty()
  caption!: string; 
}
