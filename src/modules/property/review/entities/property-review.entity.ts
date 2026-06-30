import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
  JoinColumn,
  Index,
} from 'typeorm';

import { PropertyUser } from '../../auth/entities/property-user.entity';
import { Property } from '../../property/entities/property.entity';

// Review/rating publik untuk sebuah property. Satu user hanya 1 review/property.
@Entity('property_reviews')
@Unique(['user', 'property'])
export class PropertyReview {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // ===== USER (PUBLIC) =====
  @ManyToOne(() => PropertyUser, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  @Index()
  user!: PropertyUser;

  @Column()
  user_id!: string;

  // ===== PROPERTY =====
  @ManyToOne(() => Property, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'property_id' })
  @Index()
  property!: Property;

  @Column()
  property_id!: string;

  // ===== RATING (0 - 5, step 0.5) =====
  @Column({ type: 'decimal', precision: 2, scale: 1 })
  rating!: number;

  // ===== COMMENT (opsional, max 300) =====
  @Column({ type: 'varchar', length: 300, nullable: true })
  comment?: string;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
