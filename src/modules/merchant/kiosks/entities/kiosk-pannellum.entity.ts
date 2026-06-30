import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';

import { BaseEntity } from 'src/common/entities/base.entity';

import { Kiosk } from './kiosk.entity';

export enum PannellumUploader {
  ADMIN = 'admin',
}

@Index(['kiosk'])
@Entity('kiosk_pannellums')
export class KioskPannellum extends BaseEntity {
  // ================= FILE =================

  @Column()
  filePath!: string;

  // ================= LABEL =================

  @Column({ length: 100 })
  label!: string;

  // ================= ORDER =================

  @Column({ type: 'int', default: 0 })
  order!: number;

  // ================= UPLOADER =================

  @Column({
    type: 'enum',
    enum: PannellumUploader,
    default: PannellumUploader.ADMIN,
  })
  uploadedBy!: PannellumUploader;

  // ================= SPHERE METADATA =================

  @Column({ type: 'float', default: 360 })
  haov!: number;

  @Column({ type: 'float', default: 180 })
  vaov!: number;

  @Column({ type: 'float', default: 0 })
  voffset!: number;

  // ================= RELATION =================

  @ManyToOne(() => Kiosk, (kiosk) => kiosk.pannellums, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'kiosk_id' })
  kiosk!: Kiosk;
}
