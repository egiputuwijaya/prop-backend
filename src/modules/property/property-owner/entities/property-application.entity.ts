import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from 'src/common/entities/base.entity';
import { PropertyUser } from '../../auth/entities/property-user.entity';
import { Property } from '../../property/entities/property.entity';
import { PropertyApplicationStatus } from 'src/common/enums/property/property-application-status.enum';
import { PropertyTypeEnum } from 'src/common/enums/property/property-type.enum';

@Index(['user', 'status'])
@Entity('property_applications')
export class PropertyApplication extends BaseEntity {
  @Column({
    type: 'varchar',
    length: 20,
    unique: true,
    nullable: true,
  })
  applicationCode!: string | null;

  // ================= RELATIONS =================

  @ManyToOne(() => PropertyUser, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: PropertyUser;

  @Column({ name: 'user_id' })
  userId!: string;

  // Property (bangunan) milik admin yang diajukan
  @ManyToOne(() => Property, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'property_id' })
  property?: Property;

  @Column({ name: 'property_id', nullable: true })
  propertyId?: string;

  // ================= STATUS =================

  @Column({
    type: 'enum',
    enum: PropertyApplicationStatus,
    default: PropertyApplicationStatus.DRAFT,
  })
  status!: PropertyApplicationStatus;

  // ================= DETAIL LISTING (form minimal) =================

  // Tipe property dipilih owner (sumber: PropertyTypeEnum)
  @Column({
    type: 'enum',
    enum: PropertyTypeEnum,
    nullable: true,
  })
  propertyType?: PropertyTypeEnum;

  @Column({ nullable: true })
  title?: string;

  // Alamat lengkap property
  @Column({ type: 'text', nullable: true })
  address?: string;

  // Titik lokasi (share location / map pin)
  @Column({ type: 'double precision', nullable: true })
  latitude?: number;

  @Column({ type: 'double precision', nullable: true })
  longitude?: number;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  rentalPrice?: number;

  // comma-separated: "WiFi,Parkir,AC"
  @Column({ type: 'text', nullable: true })
  facilities?: string;

  // path file foto (relatif terhadap uploads_private)
  @Column({ type: 'text', array: true, nullable: true })
  photos?: string[];

  // ================= ADMIN RESPONSE =================

  @Column({ type: 'text', nullable: true })
  rejectionReason?: string;

  // ================= TIMESTAMP =================

  @Column({ type: 'timestamp', nullable: true })
  submittedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  approvedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  rejectedAt?: Date;
}
