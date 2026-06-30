import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { Property } from './property.entity';
import { PaymentMethodEnum } from 'src/common/enums/property/payment-method.enum';

// Opsi pembayaran property yang dikelola owner.
// - QRIS: filePath (foto QRIS) + caption
// - REKENING: accountNumber + bankName
// Maksimal 3 per metode (divalidasi di service).
@Index(['property'])
@Entity('property_payments')
export class PropertyPayment extends BaseEntity {
  @Column({
    type: 'enum',
    enum: PaymentMethodEnum,
  })
  method!: PaymentMethodEnum;

  // ===== QRIS =====
  @Column({ nullable: true })
  filePath?: string;

  @Column({ length: 150, nullable: true })
  caption?: string;

  // ===== REKENING =====
  @Column({ nullable: true })
  accountNumber?: string;

  @Column({ nullable: true })
  bankName?: string;

  @Column({ type: 'int', default: 0 })
  order!: number;

  @ManyToOne(() => Property, (property) => property.propertyPayments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'property_id' })
  property!: Property;
}
