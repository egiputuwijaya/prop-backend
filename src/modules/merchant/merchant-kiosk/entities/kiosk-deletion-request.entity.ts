import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { User } from 'src/modules/merchant/auth/entities/user.entity';
import { Kiosk } from 'src/modules/merchant/kiosks/entities/kiosk.entity';

export enum KioskDeletionStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

@Index(['user', 'status'])
@Entity('kiosk_deletion_requests')
export class KioskDeletionRequest extends BaseEntity {
  @Column({
    type: 'varchar',
    length: 30,
    unique: true,
    nullable: true,
  })
  deletionCode?: string | null;
  // ================= RELATION =================

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @ManyToOne(() => Kiosk, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'kiosk_id' })
  kiosk!: Kiosk;

  // ================= STATUS =================

  @Column({
    type: 'enum',
    enum: KioskDeletionStatus,
    default: KioskDeletionStatus.PENDING,
  })
  status!: KioskDeletionStatus;

  // ================= DATA =================

  @Column({ type: 'text', nullable: true })
  reason?: string;

  // ================= VALIDATION (FRONTEND CONFIRM) =================

  @Column()
  confirmName!: string;

  // ================= TIMESTAMP =================

  @Column({ type: 'timestamp', nullable: true })
  processedAt?: Date;
}
