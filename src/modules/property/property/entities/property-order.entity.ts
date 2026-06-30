import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { Property } from './property.entity';
import { PropertyUser } from '../../auth/entities/property-user.entity';
import { RentalCategoryEnum } from 'src/common/enums/property/rental-category.enum';
import { PropertyOrderStatus } from 'src/common/enums/property/property-order-status.enum';

// Pesanan penyewaan property dari publik (customer) → masuk ke owner.
@Index(['property'])
@Index(['ownerId', 'status'])
@Entity('property_orders')
export class PropertyOrder extends BaseEntity {
  @ManyToOne(() => Property, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'property_id' })
  property!: Property;

  @Column({ name: 'property_id' })
  propertyId!: string;

  // Owner pemilik property (penerima pesanan)
  @Column({ name: 'owner_id', nullable: true })
  ownerId?: string;

  // Customer (user publik yang memesan)
  @ManyToOne(() => PropertyUser, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'customer_id' })
  customer?: PropertyUser;

  @Column({ name: 'customer_id', nullable: true })
  customerId?: string;

  // ===== DATA DIRI (snapshot, bisa diedit saat pesan) =====
  @Column()
  customerName!: string;

  @Column()
  customerPhone!: string;

  @Column()
  customerEmail!: string;

  // ===== DETAIL SEWA =====
  @Column({ type: 'enum', enum: RentalCategoryEnum })
  rentalCategory!: RentalCategoryEnum;

  @Column({ type: 'int', default: 1 })
  units!: number;

  // jumlah durasi sesuai kategori (jam/hari/bulan/tahun)
  @Column({ type: 'int', default: 1 })
  duration!: number;

  @Column({ type: 'date', nullable: true })
  startDate?: string;

  @Column({ type: 'date', nullable: true })
  endDate?: string;

  // untuk kategori HOURLY
  @Column({ nullable: true })
  startTime?: string;

  @Column({ nullable: true })
  endTime?: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  unitPrice!: number;

  @Column({ type: 'decimal', precision: 16, scale: 2, default: 0 })
  totalPrice!: number;

  @Column({ type: 'text', nullable: true })
  note?: string;

  @Column({
    type: 'enum',
    enum: PropertyOrderStatus,
    default: PropertyOrderStatus.PENDING,
  })
  status!: PropertyOrderStatus;
}
