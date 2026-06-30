import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { RentalCategoryEnum } from 'src/common/enums/property/rental-category.enum';
import { PropertyOrderStatus } from 'src/common/enums/property/property-order-status.enum';

export class CreatePropertyOrderDto {
  @IsEnum(RentalCategoryEnum)
  rentalCategory!: RentalCategoryEnum;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  units!: number;

  // jumlah durasi sesuai kategori (jam/hari/bulan/tahun)
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  duration!: number;

  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;

  @IsOptional()
  @IsString()
  startTime?: string;

  @IsOptional()
  @IsString()
  endTime?: string;

  // data diri (auto-fill dari akun, masih bisa diedit)
  @IsOptional()
  @IsString()
  customerName?: string;

  @IsOptional()
  @IsString()
  customerPhone?: string;

  @IsOptional()
  @IsString()
  customerEmail?: string;

  @IsOptional()
  @IsString()
  note?: string;
}

export class UpdatePropertyOrderStatusDto {
  @IsEnum(PropertyOrderStatus)
  status!: PropertyOrderStatus;
}

// Approve / reject pesanan dengan pesan tambahan opsional dari owner.
export class ProcessPropertyOrderDto {
  @IsOptional()
  @IsString()
  message?: string;
}
