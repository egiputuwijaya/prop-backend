import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { Zone } from './zone.entity';

@Entity('locations')
export class Location extends BaseEntity {
  @Column()
  name!: string;

  @Column({ nullable: true })
  description!: string;

  @Column({
    type: 'geometry',
    spatialFeatureType: 'Polygon',
    srid: 4326,
  })
  geom!: object;

  @OneToMany(() => Zone, (zone) => zone.location)
  zones!: Zone[];
}
