import { PartialType } from '@nestjs/swagger';
import { CreateJeridSchoolAdminDto } from './create-jerid-school-admin.dto';

export class UpdateJeridSchoolAdminDto extends PartialType(
  CreateJeridSchoolAdminDto,
) {}
