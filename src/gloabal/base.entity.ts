import {
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Column,
} from 'typeorm';

/**
 * Base entity class that provides common fields for all entities
 * This helps ensure consistency across the database schema
 */
export abstract class BaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ nullable: true })
  createdBy: string;

  @Column({ nullable: true })
  updatedBy: string;

  constructor(partial?: Partial<BaseEntity>) {
    if (partial) {
      Object.assign(this, partial);
    }
  }
}

/**
 * Base entity class for entities that belong to an establishment
 * This ensures all establishment-related entities have consistent fields
 */
export abstract class EtablissementOwnedEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  etablissementId: string;

  constructor(partial?: Partial<EtablissementOwnedEntity>) {
    super(partial);
  }
}
