import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PaymentMethodEnum } from 'src/common/enums/property/payment-method.enum';

export class CreatePropertyPaymentDto {
  @IsEnum(PaymentMethodEnum)
  method!: PaymentMethodEnum;

  // ===== REKENING =====
  @IsOptional()
  @IsString()
  accountNumber?: string;

  @IsOptional()
  @IsString()
  bankName?: string;

  // ===== QRIS (caption) =====
  @IsOptional()
  @IsString()
  caption?: string;
}

export class UpdatePropertyPaymentDto {
  @IsOptional()
  @IsString()
  accountNumber?: string;

  @IsOptional()
  @IsString()
  bankName?: string;

  @IsOptional()
  @IsString()
  caption?: string;
}
