import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';

import { BaseEntity } from 'src/common/entities/base.entity';

import { Property } from './property.entity';

export enum PannellumUploader {
  ADMIN = 'admin',
}

@Index(['property'])
@Entity('property_pannellums')
export class PropertyPannellum extends BaseEntity {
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

  @ManyToOne(() => Property, (property) => property.pannellums, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'property_id' })
  property!: Property;
}
