import { PartialType } from '@nestjs/swagger';
import { CreateB2CClientDto } from './create-b2c-client.dto';

export class UpdateB2CClientDto extends PartialType(CreateB2CClientDto) {}
