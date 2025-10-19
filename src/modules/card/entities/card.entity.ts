import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Etablissement } from '../../etablissement/entities/etablissement.entity';
import { EtablissementOwnedEntity } from '../../../gloabal/base.entity';

/**
 * @entity Card
 * @description Represents a card for an establishment
 *
 * This entity stores card theme and color preferences
 */
@Entity()
export class Card extends EtablissementOwnedEntity {
  @ApiProperty({ description: 'Theme number for the card' })
  @Column({ default: 1 })
  themeNumber: number;

  @ApiProperty({ description: 'Color number for the card' })
  @Column({ default: 1 })
  colorNumber: number;

  @ApiProperty({ description: 'Card preferences and theme settings' })
  @Column({ type: 'jsonb', nullable: true, default: {} })
  preferences: {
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
      [key: string]: any;
    };
  };

  @ManyToOne(() => Etablissement, (etablissement) => etablissement.cards)
  @JoinColumn({ name: 'etablissementId' })
  etablissement: Etablissement;
}
