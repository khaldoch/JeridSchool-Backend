import { PartialType } from '@nestjs/swagger';
import { CreateEtablissementDto } from './create-etablissement.dto';
import {
  IsOptional,
  IsUUID,
  IsArray,
  IsString,
  IsBoolean,
  IsObject,
} from 'class-validator';

export class UpdateEtablissementDto extends PartialType(
  CreateEtablissementDto,
) {
  @IsOptional()
  @IsUUID('4')
  superAdminId?: string;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  adminIds?: string[];

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  teacherIds?: string[];

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  studentIds?: string[];

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  heroImage?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  galleryImages?: string[];

  @IsOptional()
  @IsString()
  contactEmail?: string;

  @IsOptional()
  @IsString()
  contactPhone?: string;

  @IsOptional()
  @IsObject()
  socialLinks?: {
    facebook?: string;
    twitter?: string;
    instagram?: string;
    linkedin?: string;
  };

  @IsOptional()
  @IsObject()
  stats?: {
    students?: number;
    teachers?: number;
    courses?: number;
    awards?: number;
  };
}
