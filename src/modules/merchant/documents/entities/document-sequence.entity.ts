import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('document_sequences')
export class DocumentSequence {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  year!: number;

  @Column({ name: 'last_number', default: 0 })
  lastNumber!: number;
}
