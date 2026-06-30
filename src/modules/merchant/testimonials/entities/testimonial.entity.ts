import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("testimonials")
export class Testimonial {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({
    length: 100,
  })
  name!: string;

  @Column({
    length: 100,
    nullable: true,
  })
  job?: string;

  @Column({
    length: 100,
    nullable: true,
  })
  company?: string;

  @Column("text")
  message!: string;

  @Column({
    nullable: true,
  })
  avatar?: string;

  @Column({
    type: "int",
    default: 5,
  })
  rating!: number;

  @Column({
    default: true,
  })
  isPublished!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}