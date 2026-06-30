import { IsOptional, IsString } from 'class-validator';

export class SuspendOwnerDto {
  @IsOptional()
  @IsString()
  reason?: string;
}
