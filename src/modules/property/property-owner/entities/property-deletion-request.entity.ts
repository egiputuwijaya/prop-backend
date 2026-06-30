import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from 'src/common/entities/base.entity';
import { PropertyUser } from '../../auth/entities/property-user.entity';
import { Property } from '../../property/entities/property.entity';
import { PropertyDeletionStatus } from 'src/common/enums/property/property-deletion-status.enum';

@Index(['user', 'status'])
@Entity('property_deletion_requests')
export class PropertyDeletionRequest extends BaseEntity {
  // Pemohon (owner property)
  @ManyToOne(() => PropertyUser, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: PropertyUser;

  @Column({ name: 'user_id' })
  userId!: string;

  // Property yang diajukan hapus. SET NULL agar baris pengajuan tetap ada
  // sebagai riwayat setelah property dihapus permanen.
  @ManyToOne(() => Property, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'property_id' })
  property?: Property | null;

  @Column({ name: 'property_id', nullable: true })
  propertyId?: string | null;

  // Snapshot nama property (bertahan walau property sudah dihapus)
  @Column()
  propertyName!: string;

  @Column({
    type: 'enum',
    enum: PropertyDeletionStatus,
    default: PropertyDeletionStatus.PENDING,
  })
  status!: PropertyDeletionStatus;

  // Alasan dari owner
  @Column({ type: 'text', nullable: true })
  reason?: string | null;

  // Alasan penolakan dari admin
  @Column({ type: 'text', nullable: true })
  rejectionReason?: string | null;

  // Nama property yang dikonfirmasi owner (validasi)
  @Column()
  confirmName!: string;

  @Column({ type: 'timestamp', nullable: true })
  processedAt?: Date | null;
}
