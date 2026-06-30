import { Entity, ManyToOne, Unique, Column } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { Zone } from './zone.entity';
import { ZoneCategory } from './zone-category.entity';

@Entity('zone_category_rules')
@Unique(['zone', 'category'])
export class ZoneCategoryRule extends BaseEntity {
  @ManyToOne(() => Zone, (zone) => zone.rules, {
    onDelete: 'CASCADE',
  })
  zone!: Zone;

  @ManyToOne(() => ZoneCategory, (category) => category.rules, {
    eager: true,
    onDelete: 'CASCADE',
  })
  category!: ZoneCategory;

  @Column({ default: true })
  isAllowed!: boolean;
}
