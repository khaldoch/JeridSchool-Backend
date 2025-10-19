import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { AdminProfile } from '../../user-managment/admin/entities/admin-profile.entity';
import { TeacherProfile } from '../../user-managment/teacher/entities/teacher-profile.entity';
import { StudentProfile } from '../../user-managment/student/entities/student-profile.entity';
import { SuperAdminProfile } from '../../user-managment/super-admin/entities/super-admin-profile.entity';
import { Classroom } from '../../academic/classroom/entities/classroom.entity';
import { Card } from '../../card/entities/card.entity';
import { B2CClientProfile } from '../../user-managment/b2c-client/entities/b2c-client-profile.entity';

@Entity()
export class Etablissement {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty()
  @Column({ unique: true })
  name: string;
  @ApiProperty()
  @Column()
  address: string;

  @ApiProperty({ required: false })
  @Column({ nullable: true })
  logo?: string;

  @ApiProperty({ required: false })
  @Column({ nullable: true })
  url?: string;

  @ApiProperty({ required: false })
  @Column({ nullable: true, type: 'text' })
  CMSContent?: string;

  @ApiProperty({
    required: false,
    description: 'Description of the establishment',
  })
  @Column({ nullable: true, type: 'text' })
  description?: string;

  @ApiProperty({
    required: false,
    description: 'Hero image URL for the landing page',
  })
  @Column({ nullable: true })
  heroImage?: string;

  @ApiProperty({ required: false, description: 'Gallery image URLs' })
  @Column('simple-array', { nullable: true })
  galleryImages?: string[];

  @ApiProperty({ required: false, description: 'Contact email address' })
  @Column({ nullable: true })
  contactEmail?: string;

  @ApiProperty({ required: false, description: 'Contact phone number' })
  @Column({ nullable: true })
  contactPhone?: string;

  @ApiProperty({ required: false, description: 'Social media links' })
  @Column({ type: 'jsonb', nullable: true, default: {} })
  socialLinks?: {
    facebook?: string;
    twitter?: string;
    instagram?: string;
    linkedin?: string;
  };

  @ApiProperty({ required: false, description: 'Establishment statistics' })
  @Column({ type: 'jsonb', nullable: true, default: {} })
  stats?: {
    students?: number;
    teachers?: number;
    courses?: number;
    awards?: number;
  };

  @OneToMany(() => AdminProfile, (adminProfile) => adminProfile.etablissement)
  adminProfiles: AdminProfile[];

  @OneToMany(
    () => TeacherProfile,
    (teacherProfile) => teacherProfile.etablissement,
  )
  teacherProfiles: TeacherProfile[];

  @OneToMany(
    () => StudentProfile,
    (studentProfile) => studentProfile.etablissement,
  )
  studentProfiles: StudentProfile[];

  @OneToMany(
    () => B2CClientProfile,
    (b2cClientProfile) => b2cClientProfile.etablissement,
  )
  b2cClientProfiles: B2CClientProfile[];

  @OneToMany(() => Classroom, (classroom) => classroom.etablissement)
  classrooms: Classroom[];

  @OneToMany(() => Card, (card) => card.etablissement)
  cards: Card[];

  @ApiProperty({ required: false })
  @Column('simple-array', { nullable: true })
  services?: string[];

  @ManyToOne(
    () => SuperAdminProfile,
    (superAdminProfile) => superAdminProfile.etablissements,
  )
  @JoinColumn({ name: 'superAdminProfileId' })
  superAdminProfile: SuperAdminProfile;

  @Column({ nullable: true })
  superAdminProfileId: string;

  /**
   * Getter for backward compatibility
   * Returns the superAdminProfile as superAdmin
   */
  get superAdmin() {
    if (!this.superAdminProfile || !this.superAdminProfile.user) return null;

    // Return a simplified version of superAdmin for the frontend
    return {
      id: this.superAdminProfile.userId,
      firstname: this.superAdminProfile.user.firstname,
      lastname: this.superAdminProfile.user.lastname,
      email: this.superAdminProfile.user.email,
    };
  }

  /**
   * Setter for backward compatibility
   */
  set superAdmin(value: any) {
    // This is intentionally empty as we're using superAdminProfile internally
  }

  @ApiProperty({ required: false })
  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ApiProperty({ required: false })
  @Column('uuid', { nullable: true })
  createdBy: string;

  @ApiProperty({ required: false })
  @Column('uuid', { nullable: true })
  updatedBy: string;
}
