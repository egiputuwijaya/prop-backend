import { Entity, Column, OneToMany, Unique } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { ZoneCategoryRule } from './zone-category-rule.entity';

@Entity('zone_categories')
@Unique(['name'])
export class ZoneCategory extends BaseEntity {
  @Column()
  name!: string;

  @OneToMany(() => ZoneCategoryRule, (rule) => rule.category)
  rules!: ZoneCategoryRule[];
}
