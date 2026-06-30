import { Entity, Column, DeleteDateColumn, OneToMany } from 'typeorm';
import { Exclude } from 'class-transformer';

import { BaseEntity } from 'src/common/entities/base.entity';
import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';
import { PropertyOwner } from '../../property-owner/entities/property-owner.entity';

@Entity('users')
export class PropertyUser extends BaseEntity {
  @Column()
  name!: string;

  @Column({ type: 'varchar', length: 50, nullable: true, unique: true })
  userCode!: string | null;

  @Column({ unique: true })
  email!: string;

  @Column()
  @Exclude()
  password!: string;

  @Column({ type: 'text', nullable: true })
  phone!: string | null;

  @Column('text', {
    array: true,
    default: [PropertyRoleEnum.PUBLIC],
  })
  roles!: PropertyRoleEnum[];

  @Column({ default: false })
  isVerified!: boolean;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  profilePhoto!: string | null;

  // =========================
  // EMAIL VERIFICATION
  // =========================

  @Column({
    type: 'text',
    nullable: true,
  })
  emailVerificationToken!: string | null;

  @Column({
    type: 'timestamp',
    nullable: true,
  })
  emailVerificationExpire!: Date | null;

  // =========================
  // RESET PASSWORD
  // =========================

  @Column({
    type: 'text',
    nullable: true,
  })
  resetToken!: string | null;

  @Column({
    type: 'timestamp',
    nullable: true,
  })
  resetTokenExpire!: Date | null;

  // =========================
  // TWO FACTOR AUTH
  // =========================

  @Column({
    default: false,
  })
  isTwoFactorEnabled!: boolean;

  @Column({
    type: 'text',
    nullable: true,
  })
  twoFactorSecret!: string | null;

  @Column({
    type: 'text',
    nullable: true,
  })
  twoFactorTempSecret!: string | null;

  @Column({
    type: 'text',
    array: true,
    nullable: true,
  })
  twoFactorRecoveryCodes!: string[] | null;

  // =========================
  // CHANGE EMAIL
  // =========================

  @Column({
    type: 'text',
    nullable: true,
  })
  pendingEmail!: string | null;

  @Column({
    type: 'text',
    nullable: true,
  })
  emailChangeToken!: string | null;

  @Column({
    type: 'timestamp',
    nullable: true,
  })
  emailChangeTokenExpire!: Date | null;

  // =========================
  // BLOCK USER
  // =========================

  @Column({
    default: false,
  })
  isBlocked!: boolean;

  @Column({
    type: 'timestamp',
    nullable: true,
  })
  blockedAt!: Date | null;

  @Column({
    type: 'text',
    nullable: true,
  })
  blockedReason!: string | null;

  // =========================
  // SUSPEND ROLE PROPERTY OWNER (oleh admin)
  // Akun tetap bisa sebagai PUBLIC, namun fitur owner dinonaktifkan.
  // =========================

  @Column({
    type: 'timestamp',
    nullable: true,
  })
  ownerSuspendedAt!: Date | null;

  @Column({
    type: 'text',
    nullable: true,
  })
  ownerSuspendReason!: string | null;

  // =========================
  // SOFT DELETE
  // =========================

  @DeleteDateColumn({
    type: 'timestamp',
    nullable: true,
  })
  deletedAt!: Date | null;

  @Column({
    type: 'text',
    nullable: true,
  })
  deletedReason!: string | null;

  @OneToMany(() => PropertyOwner, (propertyOwner) => propertyOwner.user)
  propertyOwners?: PropertyOwner[];
}
