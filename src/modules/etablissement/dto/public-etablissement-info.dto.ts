import { ApiProperty } from '@nestjs/swagger';

export class PublicEtablissementInfoDto {
  @ApiProperty({
    description: 'The ID of the establishment',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  @ApiProperty({
    description: 'The name of the establishment',
    example: 'Jerid International School',
  })
  name: string;

  @ApiProperty({
    description: 'The logo URL of the establishment',
    example: 'https://example.com/logo.png',
    required: false,
  })
  logo?: string;
}
