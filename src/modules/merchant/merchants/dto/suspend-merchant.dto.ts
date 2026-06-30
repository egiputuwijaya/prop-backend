import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class SuspendMerchantDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  reason!: string;
}
