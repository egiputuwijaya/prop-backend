import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { User } from 'src/modules/merchant/auth/entities/user.entity';
import { Kiosk } from 'src/modules/merchant/kiosks/entities/kiosk.entity';
import { ZoneCategory } from 'src/modules/merchant/kiosks/entities/zone-category.entity';
import { ProductPhoto } from './product-photo.entity';
import { KioskPannellum } from '../../kiosks/entities/kiosk-pannellum.entity';

export enum KioskApplicationStatus {
  DRAFT = 'draft',
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

@Index(['user', 'status'])
@Entity('kiosk_applications')
export class KioskApplication extends BaseEntity {
  @Column({
    type: 'varchar',
    length: 20,
    unique: true,
    nullable: true,
  })
  applicationCode!: string | null;
  // ================= RELATION =================

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @ManyToOne(() => Kiosk, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'kiosk_id' })
  kiosk?: Kiosk;

  // ================= STATUS =================

  @Column({
    type: 'enum',
    enum: KioskApplicationStatus,
    default: KioskApplicationStatus.DRAFT,
  })
  status!: KioskApplicationStatus;

  // ================= STEP 1: DATA PEDAGANG =================

  @Column({ nullable: true })
  categoryId?: string;

  // ================= STEP 3: INFO USAHA =================

  @Column({ nullable: true })
  businessName?: string;

  @Column({
    unique: true,
    nullable: true,
  })
  slug?: string;

  @Column({ type: 'text', nullable: true })
  businessDescription?: string;

  @Column({ type: 'text', nullable: true })
  products?: string;

  @Column({ type: 'time', nullable: true })
  openHour?: string;

  @Column({ type: 'time', nullable: true })
  closeHour?: string;

  @Column({ nullable: true })
  facebook?: string;

  @Column({ nullable: true })
  instagram?: string;

  @Column({ nullable: true })
  tiktok?: string;

  // ================= RENTAL FIELDS (OPSIONAL) =================

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  priceMonthly?: number;

  @Column({ type: 'decimal', precision: 8, scale: 2, nullable: true })
  areaSqm?: number;

  @Column({ type: 'int', nullable: true })
  contractMinMonths?: number;

  @Column({ type: 'text', nullable: true })
  facilities?: string; // comma-separated: "Listrik,Air,WiFi,Parkir"

  // ================= STEP 4: DOKUMEN =================

  @Column({ nullable: true })
  logoUrl?: string;

  @OneToMany(() => ProductPhoto, (photo) => photo.kioskApplication, {
    cascade: true,
  })
  productPhotos!: ProductPhoto[];

  // ================= ADMIN RESPONSE =================

  @Column({ type: 'text', nullable: true })
  rejectionReason?: string;

  // ================= TIMESTAMP TAMBAHAN =================

  @Column({ type: 'timestamp', nullable: true })
  submittedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  approvedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  rejectedAt?: Date;

  @ManyToOne(() => ZoneCategory)
  @JoinColumn({ name: 'categoryId' })
  category!: ZoneCategory;
}
