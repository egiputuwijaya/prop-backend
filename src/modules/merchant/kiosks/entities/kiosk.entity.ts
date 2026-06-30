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
import { KioskStatus } from 'src/common/enums/merchant/kiosk-status.enum';
import { Review } from 'src/modules/merchant/reviews/entities/review.entity';
import { KioskApplication } from 'src/modules/merchant/merchants/entities/kiosk-application.entity';
import { KioskPannellum } from './kiosk-pannellum.entity';

@Entity('kiosks')
@Unique(['zone', 'sequence'])
export class Kiosk extends BaseEntity {
  @Column()
  code!: string;

  @Column()
  sequence!: number;

  @Column({ nullable: true })
  displayName?: string;

  @Column({
    type: 'enum',
    enum: KioskStatus,
    default: KioskStatus.AVAILABLE,
  })
  status!: KioskStatus;

  @ManyToOne(() => Zone, (zone) => zone.kiosks, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'zone_id' })
  zone!: Zone;

  @Column({
    type: 'geometry',
    spatialFeatureType: 'Polygon',
    srid: 4326,
  })
  geometry: any;

  // ======================================
  // RELATION: REVIEWS
  // ======================================
  @OneToMany(() => Review, (review) => review.kiosk)
  reviews!: Review[];

  // ======================================
  // RELATION: APPLICATIONS
  // ======================================
  @OneToMany(() => KioskApplication, (application) => application.kiosk)
  applications!: KioskApplication[];

  // ======================================
  // RELATION: PANNELLUM
  // ======================================
  @OneToMany(() => KioskPannellum, (pannellum) => pannellum.kiosk, {
    cascade: true,
  })
  pannellums!: KioskPannellum[];
}
