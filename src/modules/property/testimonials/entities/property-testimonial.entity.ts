import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('property_testimonials')
export class PropertyTestimonial {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 100 })
  name!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  job?: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  company?: string | null;

  @Column({ type: 'text' })
  message!: string;

  // Path relatif file avatar (mis. "testimonials/<uuid>.jpg"); disajikan
  // via GET property/testimonials/avatar/:filename.
  @Column({ type: 'varchar', length: 255, nullable: true })
  avatar?: string | null;

  @Column({ type: 'int', default: 5 })
  rating!: number;

  @Column({ default: true })
  isPublished!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
