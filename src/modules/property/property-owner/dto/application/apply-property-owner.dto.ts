import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class ApplyPropertyOwnerDto {
  // Catatan: nama, email, dan nomor telepon TIDAK diambil dari form.
  // Ketiganya bersumber dari akun user (PropertyUser) dan tidak dapat diubah.

  @IsString()
  @IsNotEmpty()
  identityNumber!: string;

  @IsString()
  @IsNotEmpty()
  address!: string;

  @IsOptional()
  @IsString()
  experience?: string;
}
