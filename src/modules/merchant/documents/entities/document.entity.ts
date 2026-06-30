import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from 'src/modules/merchant/auth/entities/user.entity';
import { DocumentType } from 'src/common/enums/merchant/document-types.enum';

@Entity('documents')
export class Document {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // nomor surat (harus unik)
  @Column({ unique: true })
  number!: string;

  // relasi ke user
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'user_id' })
  userId!: string;

  // snapshot nama (biar aman kalau user berubah)
  @Column()
  name!: string;

  // tanggal dikeluarkan (approvedAt)
  @Column({ type: 'timestamp' })
  issuedAt!: Date;

  // lokasi file PDF
  @Column()
  pdfUrl!: string;

  // timestamp sistem
  @CreateDateColumn()
  createdAt!: Date;

  @Column({
    type: 'enum',
    enum: DocumentType,
  })
  type!: DocumentType;
}
