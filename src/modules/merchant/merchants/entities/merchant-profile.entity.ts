import {
  Entity,
  PrimaryGeneratedColumn,
  OneToOne,
  JoinColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';
import { User } from 'src/modules/merchant/auth/entities/user.entity';
import { MerchantVerificationStatus } from 'src/common/enums/merchant/merchant-verification-status';
import { MerchantAccessStatusEnum } from 'src/common/enums/merchant/merchant-access-status.enum';

@Entity('merchant_profiles')
export class MerchantProfile {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    type: 'varchar',
    length: 20,
    unique: true,
    nullable: true,
  })
  merchantCode!: string | null;

  @OneToOne(() => User, (user) => user.merchantProfile)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'user_id', unique: true })
  userId!: string;

  @Column({ nullable: true })
  nik?: string;

  @Column({ nullable: true })
  birthPlace?: string;

  @Column({ type: 'date', nullable: true })
  birthDate?: Date;

  @Column({ nullable: true })
  address?: string;

  @Column({ nullable: true })
  nibNumber?: string;

  @Column({ nullable: true })
  ktpFile?: string;

  @Column({ nullable: true })
  nibFile?: string;

  @Column({
    type: 'enum',
    enum: MerchantVerificationStatus,
    default: MerchantVerificationStatus.PENDING,
  })
  verificationStatus!: MerchantVerificationStatus;

  @Column({
    type: 'enum',
    enum: MerchantAccessStatusEnum,
    default: MerchantAccessStatusEnum.ACTIVE,
  })
  accessStatus!: MerchantAccessStatusEnum;

  @Column({ type: 'timestamp', nullable: true })
  submittedAt?: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  approvedAt?: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  rejectedAt?: Date | null;

  @Column({ type: 'text', nullable: true })
  rejectionReason?: string | null;

  @Column({ type: 'timestamp', nullable: true })
  suspendedAt?: Date | null;

  @Column({ type: 'text', nullable: true })
  suspendReason?: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
