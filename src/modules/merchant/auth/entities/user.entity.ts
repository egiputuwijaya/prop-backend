import { Entity, Column, OneToOne, OneToMany, DeleteDateColumn } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { RoleEnum } from '../../../../common/enums/merchant/role.enum';
import { MerchantProfile } from 'src/modules/merchant/merchants/entities/merchant-profile.entity';
import { Review } from 'src/modules/merchant/reviews/entities/review.entity';
import { Exclude } from 'class-transformer';

@Entity('users')
export class User extends BaseEntity {
  @Column({
    type: 'varchar',
    length: 50,
    unique: true,
    nullable: true,
  })
  userCode!: string | null;
  @Column()
  name!: string;

  @Column({ unique: true })
  email!: string;

  @Column()
  @Exclude()
  password!: string;

  @Column({ type: 'text', nullable: true }) // <-- perbaiki di sini
  phone!: string | null;

  @Column('text', { array: true, default: [RoleEnum.PUBLIC] })
  roles!: RoleEnum[];

  @Column({ default: false })
  isVerified!: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  profilePhoto!: string | null;

  @Column({ type: 'text', nullable: true })
  emailVerificationToken!: string | null;

  @Column({ type: 'timestamp', nullable: true })
  emailVerificationExpire!: Date | null;

  @Column({ type: 'text', nullable: true })
  resetToken!: string | null;

  @Column({ type: 'timestamp', nullable: true })
  resetTokenExpire!: Date | null;

  @Column({ default: false })
  isTwoFactorEnabled!: boolean;

  @Column({ type: 'text', nullable: true })
  twoFactorSecret!: string | null;

  @Column({ type: 'text', nullable: true })
  twoFactorTempSecret!: string | null;

  @Column({ type: 'text', array: true, nullable: true })
  twoFactorRecoveryCodes!: string[] | null;

  @Column({ type: 'text', nullable: true })
  pendingEmail!: string | null;

  @Column({ type: 'text', nullable: true })
  emailChangeToken!: string | null;

  @Column({ type: 'timestamp', nullable: true })
  emailChangeTokenExpire!: Date | null;

  @Column({ default: false })
  isBlocked!: boolean;

  @Column({ type: 'timestamp', nullable: true })
  blockedAt!: Date | null;

  @Column({ type: 'text', nullable: true })
  blockedReason!: string | null;

  @DeleteDateColumn({ type: 'timestamp', nullable: true })
  deletedAt!: Date | null;

  @Column({ type: 'text', nullable: true })
  deletedReason!: string | null;

  @OneToOne(() => MerchantProfile, (mp) => mp.user, {
    cascade: false,
  })
  merchantProfile?: MerchantProfile | null;

  @OneToMany(() => Review, (review) => review.user)
  reviews!: Review[];
}
