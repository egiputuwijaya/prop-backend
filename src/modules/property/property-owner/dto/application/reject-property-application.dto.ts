import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class RejectPropertyApplicationDto {
  @IsString()
  @IsNotEmpty({ message: 'Alasan penolakan wajib diisi' })
  @MinLength(10, { message: 'Alasan penolakan terlalu pendek' })
  reason!: string;
}
