import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, Unique } from 'typeorm';
import { Role } from '../../../auth/enums/role.enum';

@Entity('role_service_templates')
@Unique(['role', 'serviceId'])
export class RoleServiceTemplate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('varchar', { length: 50 })
  role: Role;

  @Column('varchar', { length: 100 })
  serviceId: string;

  @Column('boolean', { default: true })
  isEnabledByDefault: boolean;

  @Column('jsonb', { default: '{}' })
  features: object;

  @CreateDateColumn()
  createdAt: Date;
}