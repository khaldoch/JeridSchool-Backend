import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsArray,
  IsBoolean,
  IsDate,
  IsUUID,
  IsUrl,
  IsEmail,
  IsPhoneNumber,
  IsObject,
  IsNumber,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateEtablissementDto {
  @ApiProperty({
    description: 'The name of the Etablissement.',
    example: 'Etablissement ABC',
  })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({
    description: 'The address of the Etablissement.',
    example: '123 Main St, City, Country',
  })
  @IsNotEmpty()
  @IsString()
  address: string;

  @ApiProperty({
    description: 'Logo URL of the Etablissement.',
    example: 'https://example.com/logo.png',
    required: false,
  })
  @IsOptional()
  @IsString()
  logo?: string;

  @ApiProperty({
    description: 'URL slug for the Etablissement (used in website URLs).',
    example: 'jerid-international',
    required: false,
  })
  @IsOptional()
  @IsString()
  url?: string;

  @ApiProperty({
    description:
      'Content for CMS (Content Management System) for the Etablissement.',
    example: 'Welcome to Etablissement ABC',
    required: false,
  })
  @IsOptional()
  @IsString()
  CMSContent?: string;

  @ApiProperty({
    description: 'Description of the establishment',
    example: 'A premier educational institution dedicated to excellence',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Hero image URL for the landing page',
    example: 'https://example.com/hero.jpg',
    required: false,
  })
  @IsOptional()
  @IsString()
  heroImage?: string;

  @ApiProperty({
    description: 'Gallery image URLs',
    example: [
      'https://example.com/gallery1.jpg',
      'https://example.com/gallery2.jpg',
    ],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  galleryImages?: string[];

  @ApiProperty({
    description: 'Contact email address',
    example: 'contact@school.com',
    required: false,
  })
  @IsOptional()
  @IsString()
  contactEmail?: string;

  @ApiProperty({
    description: 'Contact phone number',
    example: '+21612345678',
    required: false,
  })
  @IsOptional()
  @IsString()
  contactPhone?: string;

  @ApiProperty({
    description: 'Social media links',
    example: {
      facebook: 'https://facebook.com/school',
      twitter: 'https://twitter.com/school',
      instagram: 'https://instagram.com/school',
      linkedin: 'https://linkedin.com/school',
    },
    required: false,
  })
  @IsOptional()
  socialLinks?: {
    facebook?: string;
    twitter?: string;
    instagram?: string;
    linkedin?: string;
  };

  @ApiProperty({
    description: 'Establishment statistics',
    example: {
      students: 500,
      teachers: 50,
      courses: 30,
      awards: 10,
    },
    required: false,
  })
  @IsOptional()
  stats?: {
    students?: number;
    teachers?: number;
    courses?: number;
    awards?: number;
  };

  @ApiProperty({
    description: 'A list of services provided by the Etablissement.',
    example: ['Maths', 'Science', 'Language'],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  services?: string[];

  @ApiProperty({
    description: 'Whether the Etablissement is active or not.',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({
    description: 'A list of Admin IDs associated with the Etablissement.',
    example: [1, 2],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  adminIds?: string[];

  @ApiProperty({
    description: 'A list of Teacher IDs associated with the Etablissement.',
    example: [1, 2],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  teacherIds?: string[];

  @ApiProperty({
    description: 'A list of Student IDs associated with the Etablissement.',
    example: [1, 2],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  studentIds?: string[];

  @ApiProperty({
    description: 'The super admin ID associated with the Etablissement.',
    example: 'superAdminId',
    required: false,
  })
  @IsOptional()
  @IsUUID('4')
  superAdminId?: string;

  @ApiProperty({
    description: 'The user who created this Etablissement.',
    example: 'admin1',
    required: false,
  })
  @IsOptional()
  @IsUUID('4')
  createdBy?: string;

  @ApiProperty({
    description: 'The user who last updated this Etablissement.',
    example: 'admin2',
    required: false,
  })
  @IsOptional()
  @IsUUID('4')
  updatedBy?: string;

  @ApiProperty({
    description: 'The creation date of the Etablissement.',
    example: '2025-02-06T00:00:00Z',
    required: false,
  })
  @IsOptional()
  @IsDate()
  createdAt?: Date;

  @ApiProperty({
    description: 'The last update date of the Etablissement.',
    example: '2025-02-06T00:00:00Z',
    required: false,
  })
  @IsOptional()
  @IsDate()
  updatedAt?: Date;

  constructor(partial: Partial<CreateEtablissementDto>) {
    Object.assign(this, partial);
  }
}
