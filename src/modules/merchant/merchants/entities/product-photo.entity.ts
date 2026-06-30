import { Entity, Column, ManyToOne, JoinColumn, Index, Unique } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { KioskApplication } from './kiosk-application.entity';

@Index(['kioskApplication'])
@Unique(['kioskApplication', 'order'])
@Entity('product_photos')
export class ProductPhoto extends BaseEntity {
  @Column()
  filePath!: string;

  @Column({ length: 100 })
  caption!: string;

  @Column({ type: 'int' })
  order!: number;

  @ManyToOne(() => KioskApplication, (kiosk) => kiosk.productPhotos, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'kiosk_application_id' })
  kioskApplication!: KioskApplication;
}
