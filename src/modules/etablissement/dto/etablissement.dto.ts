import { ApiProperty } from '@nestjs/swagger';

export class EtablissementDTO {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  address: string;

  @ApiProperty({ required: false })
  logo?: string;

  @ApiProperty({ required: false })
  url?: string;

  @ApiProperty({ required: false })
  isActive: boolean;
}
