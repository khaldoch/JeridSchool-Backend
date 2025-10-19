import { Entity, Column, PrimaryColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { ServiceCategory } from '../interfaces/service.interface';

@Entity('service_definitions')
export class ServiceDefinition {
  @PrimaryColumn('varchar', { length: 100 })
  id: string;

  @Column('varchar', { length: 255 })
  name: string;

  @Column('varchar', { length: 100 })
  category: ServiceCategory;

  @Column('boolean', { default: false })
  isCore: boolean;

  @Column('text', { array: true, default: '{}' })
  dependencies: string[];

  @Column('text', { array: true, default: '{}', nullable: true })
  optionalDependencies: string[];

  @Column('text', { array: true, default: '{}' })
  compatibleRoles: string[];

  @Column('text', { nullable: true })
  description: string;

  @Column('jsonb', { default: '{}' })
  features: object;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}