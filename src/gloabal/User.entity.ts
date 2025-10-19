import { Role } from '../auth/enums/role.enum';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  TableInheritance,
} from 'typeorm';

@Entity()
@TableInheritance({ column: { type: 'varchar', name: 'type' } })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;
  @Column()
  cin: string;
  @Column()
  firstname: string;
  @Column({ nullable: true })
  avatar: string;
  @Column()
  lastname: string;
  @Column()
  password: string;
  @Column({ type: 'enum', enum: Role })
  role: Role;
  @Column({ unique: true })
  email: string;
  @Column()
  gender: string;
  @Column({ type: 'date', nullable: true })
  birthday: Date;
  @Column({ default: false })
  isActive: boolean;
  @Column({ default: true })
  userOnboarding: boolean;
  @Column({ nullable: true })
  address: string;
  @Column({ nullable: true })
  phone: string;

  @Column({ length: 2, default: 'XX' })
  language: string;
  @CreateDateColumn()
  createdAt: Date;
  @UpdateDateColumn()
  updatedAt: Date;
  @Column({ nullable: true })
  createdBy: string;
  @Column({ nullable: true })
  updatedBy: string;
  @Column({ nullable: true })
  etablissementId: string;
}
