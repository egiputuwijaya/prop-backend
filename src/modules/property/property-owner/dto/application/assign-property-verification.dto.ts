import {
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  ValidateIf,
} from 'class-validator';

/**
 * DTO yang dipakai admin saat memetakan pengajuan property ke zona +
 * menggambar polygon geolokasi. Semua field opsional:
 * - Jika zona/lokasi belum dipetakan, admin tetap bisa lanjut (tampil "-").
 * - coordinates berformat [ [lng, lat], ... ] (ring polygon).
 */
export class AssignPropertyVerificationDto {
  @IsOptional()
  @ValidateIf((o) => o.zoneId !== null && o.zoneId !== '')
  @IsUUID()
  zoneId?: string | null;

  @IsOptional()
  @IsArray()
  coordinates?: number[][] | null;

  @IsOptional()
  @IsString()
  displayName?: string;
}
