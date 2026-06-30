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

import { User } from 'src/modules/merchant/auth/entities/user.entity';
import { Kiosk } from 'src/modules/merchant/kiosks/entities/kiosk.entity';

@Entity('reviews')
@Unique(['user', 'kiosk'])
export class Review {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // ==============================
  // RELATION: USER (Public)
  // ==============================
  @ManyToOne(() => User, (user) => user.reviews, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  @Index()
  user!: User;

  @Column()
  user_id!: string;

  // ==============================
  // RELATION: KIOSK
  // ==============================
  @ManyToOne(() => Kiosk, (kiosk) => kiosk.reviews, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'kiosk_id' })
  @Index()
  kiosk!: Kiosk;

  @Column()
  kiosk_id!: string;

  // ==============================
  // RATING (0 - 5, step 0.5)
  // ==============================
  @Column({
    type: 'decimal',
    precision: 2,
    scale: 1,
  })
  rating!: number;

  // ==============================
  // COMMENT (Optional, max 300)
  // ==============================
  @Column({
    type: 'varchar',
    length: 300,
    nullable: true,
  })
  comment?: string;

  // ==============================
  // TIMESTAMPS
  // ==============================
  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
