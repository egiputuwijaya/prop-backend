import { IsNotEmpty, IsString } from 'class-validator';

export class ApplyPropertyApplicationDto {
  @IsString()
  @IsNotEmpty({ message: 'Property wajib dipilih' })
  propertyId!: string;
}
