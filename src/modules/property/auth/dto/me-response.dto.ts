import { ApiProperty } from '@nestjs/swagger';

class MeUserDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  phone!: string;

  @ApiProperty()
  isVerified!: boolean;

  @ApiProperty({ type: [String] })
  roles!: string[];

  @ApiProperty()
  isTwoFactorEnabled!: boolean;
}

export class MeResponseDto {
  @ApiProperty({ type: MeUserDto })
  user!: MeUserDto;
}
