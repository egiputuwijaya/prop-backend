import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApplicationStatus } from 'src/common/enums/merchant/application-status.enum';

export class ReviewMerchantApplicationDto {
  @IsEnum(ApplicationStatus)
  status!: ApplicationStatus;

  /**
   * Wajib kalau REJECTED
   */
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}
