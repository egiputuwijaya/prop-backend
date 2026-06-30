import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
  OneToMany,
} from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { Zone } from './zone.entity';
import { PropertyPannellum } from './property-pannellum.entity';
import { PropertyPhoto } from './property-photo.entity';
import { PropertyPayment } from './property-payment.entity';
import { PropertyUser } from '../../auth/entities/property-user.entity';

import { PropertyStatusEnum } from 'src/common/enums/property/property-status.enum';
import { PropertyAvailabilityEnum } from 'src/common/enums/property/property-availability.enum';
import { PropertyTypeEnum } from 'src/common/enums/property/property-type.enum';
import { RentalCategoryEnum } from 'src/common/enums/property/rental-category.enum';

@Entity('properties')
@Unique(['zone', 'sequence'])
export class Property extends BaseEntity {
  // Kode & sequence kini nullable: property hasil verifikasi pengajuan owner
  // bisa belum dipetakan ke zona (lokasi/zona belum tersedia → tampil "-").
  @Column({ nullable: true })
  code?: string;

  @Column({ nullable: true })
  sequence?: number;

  @Column({ nullable: true })
  displayName?: string;

  @Column({
    type: 'enum',
    enum: PropertyStatusEnum,
    default: PropertyStatusEnum.DRAFT,
  })
  status!: PropertyStatusEnum;

  @Column({
    type: 'enum',
    enum: PropertyAvailabilityEnum,
    default: PropertyAvailabilityEnum.INACTIVE,
  })
  availability!: PropertyAvailabilityEnum;

  @Column({
    type: 'enum',
    enum: PropertyTypeEnum,
    default: PropertyTypeEnum.OTHER,
  })
  propertyType!: PropertyTypeEnum;

  @Column('text', {
    array: true,
    default: [],
  })
  rentalCategories!: RentalCategoryEnum[];

  // Jumlah unit yang tersedia untuk disewakan (diatur owner).
  @Column({ type: 'int', default: 1 })
  totalUnits!: number;

  // Zona kini opsional: bisa diverifikasi walau lokasi/zona belum dipetakan.
  @ManyToOne(() => Zone, (zone) => zone.properties, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'zone_id' })
  zone?: Zone;

  // Geometry polygon kini opsional (admin bisa belum menggambar polygon).
  @Column({
    type: 'geometry',
    spatialFeatureType: 'Polygon',
    srid: 4326,
    nullable: true,
  })
  geometry?: any;

  // ======================================
  // DATA PENGAJUAN OWNER (denormalisasi saat verifikasi)
  // Disalin dari PropertyApplication ketika admin menekan "Terverifikasi",
  // agar API publik/owner mandiri tanpa join ke tabel pengajuan.
  // ======================================
  @ManyToOne(() => PropertyUser, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'owner_id' })
  owner?: PropertyUser;

  @Column({ name: 'owner_id', nullable: true })
  ownerId?: string;

  @Column({ nullable: true })
  title?: string;

  @Column({ type: 'text', nullable: true })
  address?: string;

  @Column({ type: 'double precision', nullable: true })
  latitude?: number;

  @Column({ type: 'double precision', nullable: true })
  longitude?: number;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  rentalPrice?: number;

  // Harga per kategori sewa yang diatur owner, mis. { HOURLY: 50000, DAILY: 300000 }
  @Column({ type: 'jsonb', nullable: true })
  rentalPrices?: Record<string, number>;

  // comma-separated: "WiFi,Parkir,AC"
  @Column({ type: 'text', nullable: true })
  facilities?: string;

  // path file foto pengajuan owner (relatif terhadap uploads_private)
  @Column({ type: 'text', array: true, nullable: true })
  photos?: string[];

  // Keunggulan property (Highlights) beserta deskripsinya
  @Column({ type: 'jsonb', nullable: true, default: [] })
  highlights?: { category: string; caption: string }[];

  // ======================================
  // RELATION: PANNELLUM (360 / panorama)
  // ======================================
  @OneToMany(() => PropertyPannellum, (pannellum) => pannellum.property, {
    cascade: true,
  })
  pannellums!: PropertyPannellum[];

  // ======================================
  // RELATION: FOTO GALERI (dikelola owner, dengan caption)
  // ======================================
  @OneToMany(() => PropertyPhoto, (photo) => photo.property, {
    cascade: true,
  })
  propertyPhotos!: PropertyPhoto[];

  // ======================================
  // RELATION: OPSI PEMBAYARAN (QRIS / REKENING)
  // ======================================
  @OneToMany(() => PropertyPayment, (payment) => payment.property, {
    cascade: true,
  })
  propertyPayments!: PropertyPayment[];
}
