import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { Property } from './property.entity';

// Foto galeri property yang dikelola owner (dengan caption), mirip ProductPhoto
// pada merchant hub. Disimpan di uploads_private/property-application/photos.
@Index(['property'])
@Entity('property_photos')
export class PropertyPhoto extends BaseEntity {
  @Column()
  filePath!: string;

  @Column({ length: 150, nullable: true })
  caption?: string;

  @Column({ type: 'int', default: 0 })
  order!: number;

  @ManyToOne(() => Property, (property) => property.propertyPhotos, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'property_id' })
  property!: Property;
}
