import { IsEnum, IsOptional, IsString, Length } from 'class-validator';
import { KioskDeletionStatus } from '../entities/kiosk-deletion-request.entity';

export class ProcessDeleteDto {
  @IsEnum(KioskDeletionStatus)
  status!: KioskDeletionStatus;

  @IsOptional()
  @IsString()
  @Length(5, 300)
  reason?: string;
}
