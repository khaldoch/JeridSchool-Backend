import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Etablissement } from '../../etablissement/entities/etablissement.entity';

@Entity()
export class CardTemplate {
  @ApiProperty({ description: 'Unique identifier for the template' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'Human-readable template name' })
  @Column({ type: 'varchar', length: 100 })
  name: string;

  @ApiProperty({ description: 'URL to a preview image of the template' })
  @Column({ type: 'varchar', length: 255, nullable: true })
  previewImageUrl: string;

  @ApiProperty({
    description: 'Template configuration (JSON, HTML/CSS, or reference)',
  })
  @Column({ type: 'jsonb' })
  config: {
    html?: string;
    css?: string;
    theme?: {
      id: string;
      name: string;
      primaryColor: string;
      secondaryColor: string;
      accentColor: string;
      textColor: string;
    };
    fontStyle?: string;
    additionalInfo?: string;
    customFields?: {
      cardLayout?: 'horizontal' | 'vertical';
      showQRCode?: boolean;
      qrCodeData?: string;
      qrCodeSize?: number;
      qrCodePosition?: {
        x: number;
        y: number;
      };
      [key: string]: any;
    };
    [key: string]: any; // Allow any additional properties for flexibility
  };

  @ApiProperty({ description: 'Description of the template' })
  @Column({ type: 'text', nullable: true })
  description: string;

  @ApiProperty({
    description: 'ID of the establishment this template belongs to',
  })
  @Column({ type: 'uuid', unique: true })
  etablissementId: string;

  @OneToOne(() => Etablissement)
  @JoinColumn({ name: 'etablissementId' })
  etablissement: Etablissement;
}
