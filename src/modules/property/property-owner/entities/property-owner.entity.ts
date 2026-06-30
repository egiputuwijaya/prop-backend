import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { PropertyUser } from "../../auth/entities/property-user.entity";
import { BaseEntity } from "src/common/entities/base.entity";
import { PropertyOwnerVerificationStatus } from "src/common/enums/property/property-owner-verification-status.enum";

@Entity('property_owners')
export class PropertyOwner extends BaseEntity {
 
  @ManyToOne(() => PropertyUser, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'user_id',
  })
  user!: PropertyUser;

  @Column({
    name: 'user_id',
  })
  userId!: string;

  @Column({
    nullable: true,
    unique: true,
  })
  ownerCode!: string;

  @Column()
  fullName!: string;

  @Column()
  phone!: string;

  @Column()
  identityNumber!: string;

  @Column({
    nullable: true,
  })
  identityPhoto!: string;

  @Column('text')
  address!: string;

  @Column('text', {
    nullable: true,
  })
  experience!: string;

  @Column({
    type: 'enum',
    enum: PropertyOwnerVerificationStatus,
    default: PropertyOwnerVerificationStatus.PENDING,
  })
  verificationStatus!: PropertyOwnerVerificationStatus;

  @Column({
    nullable: true,
  })
  rejectionReason!: string;

  @Column({
    nullable: true,
  })
  verifiedAt!: Date;

  @Column({
    nullable: true,
  })
  verifiedBy!: string;
}
