import { IsNotEmpty, IsString } from 'class-validator';

export class RejectMerchantDto {
  @IsString()
  @IsNotEmpty({
    message: 'Alasan penolakan wajib diisi',
  })
  reason!: string;
}