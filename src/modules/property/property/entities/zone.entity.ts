import { Entity, Column, ManyToOne, OneToMany, Unique } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { Location } from './location.entity';
import { Property } from './property.entity';
import { ZoneCategoryRule } from './zone-category-rule.entity';

@Entity('zones')
@Unique(['location', 'name'])
@Unique(['code'])
export class Zone extends BaseEntity {
  @Column()
  name!: string;

  @Column({ length: 3 })
  code!: string;

  @Column({ nullable: true })
  description?: string;

  @ManyToOne(() => Location, (location) => location.zones, {
    onDelete: 'CASCADE',
  })
  location!: Location;

  @Column({
    type: 'geometry',
    spatialFeatureType: 'Polygon',
    srid: 4326,
  })
  geom!: object;

  @OneToMany(() => Property, (property) => property.zone)
  properties!: Property[];

  @OneToMany(() => ZoneCategoryRule, (rule) => rule.zone)
  rules!: ZoneCategoryRule[];
}
