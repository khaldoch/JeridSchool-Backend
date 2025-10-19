import { Controller, Post, Body, Patch, Param } from '@nestjs/common';
import { JeridSchoolAdminService } from './jerid-school-admin.service';
import { CreateJeridSchoolAdminDto } from './dto/create-jerid-school-admin.dto';
import { UpdateJeridSchoolAdminDto } from './dto/update-jerid-school-admin.dto';

@Controller('jerid-school-admin')
export class JeridSchoolAdminController {
  constructor(
    private readonly jeridSchoolAdminService: JeridSchoolAdminService,
  ) {}

  @Post()
  create(@Body() createJeridSchoolAdminDto: CreateJeridSchoolAdminDto) {
    return this.jeridSchoolAdminService.create(createJeridSchoolAdminDto);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateJeridSchoolAdminDto: UpdateJeridSchoolAdminDto,
  ) {
    return this.jeridSchoolAdminService.update(id, updateJeridSchoolAdminDto);
  }
}
