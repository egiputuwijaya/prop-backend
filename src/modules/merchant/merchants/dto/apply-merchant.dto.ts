import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class ApplyMerchantDto {
  @IsString()
  @IsNotEmpty()
  nik!: string;

  @IsString()
  @IsNotEmpty()
  birthPlace!: string;

  @IsDateString()
  birthDate!: Date;

  @IsString()
  @IsNotEmpty()
  address!: string;

  @IsString()
  @IsNotEmpty()
  nibNumber!: string;

  @IsOptional()
  @IsString()
  ktpFile?: string;

  @IsOptional()
  @IsString()
  nibFile?: string;
}
