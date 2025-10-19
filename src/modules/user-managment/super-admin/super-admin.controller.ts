import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpException,
  HttpStatus,
  Query,
  HttpCode,
} from '@nestjs/common';
import { Public } from '../../../auth/decorators/public.decorator';
import { SuperAdminService } from './super-admin.service';
import { CreateSuperAdminDto } from './dto/create-super-admin.dto';
import { UpdateSuperAdminDto } from './dto/update-super-admin.dto';
import { SuperAdmin } from './entities/super-admin.entity';

@Controller('super-admin')
export class SuperAdminController {
  constructor(private readonly superAdminService: SuperAdminService) {}

  @Post()
  @Public()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() createSuperAdminDto: CreateSuperAdminDto,
  ): Promise<SuperAdmin> {
    try {
      console.log(
        'Creating super admin with data:',
        JSON.stringify(createSuperAdminDto),
      );
      return await this.superAdminService.create(createSuperAdminDto);
    } catch (error) {
      console.error('Error in super admin controller:', error);
      if (error.code === '23505') {
        // PostgreSQL unique constraint violation code
        throw new HttpException('Email already exists', HttpStatus.CONFLICT);
      }
      throw new HttpException(
        `Failed to create super admin: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get()
  async findAll(@Query('active') active?: boolean): Promise<SuperAdmin[]> {
    try {
      const superAdmins = await this.superAdminService.findAll();
      if (active !== undefined) {
        return superAdmins.filter((admin) => admin.isActive === active);
      }
      return superAdmins;
    } catch (error) {
      throw new HttpException(
        'Failed to fetch super admins' + error,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<SuperAdmin> {
    try {
      const superAdmin = await this.superAdminService.findOne(id);
      if (!superAdmin) {
        throw new HttpException('Super admin not found', HttpStatus.NOT_FOUND);
      }
      return superAdmin;
    } catch (error) {
      if (error.status === HttpStatus.NOT_FOUND) throw error;
      throw new HttpException(
        'Failed to fetch super admin',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateSuperAdminDto: UpdateSuperAdminDto,
  ): Promise<SuperAdmin> {
    try {
      const updatedAdmin = await this.superAdminService.update(
        id,
        updateSuperAdminDto,
      );
      if (!updatedAdmin) {
        throw new HttpException('Super admin not found', HttpStatus.NOT_FOUND);
      }
      return updatedAdmin;
    } catch (error) {
      if (error.status === HttpStatus.NOT_FOUND) throw error;
      throw new HttpException(
        'Failed to update super admin',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string): Promise<void> {
    try {
      await this.superAdminService.remove(id);
    } catch (error) {
      if (error.message === 'SuperAdmin not found') {
        throw new HttpException('Super admin not found', HttpStatus.NOT_FOUND);
      }
      throw new HttpException(
        'Failed to delete super admin',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Patch(':id/activate')
  async activate(@Param('id') id: string): Promise<SuperAdmin> {
    try {
      return await this.superAdminService.activate(id);
    } catch (error) {
      if (error.message === 'SuperAdmin not found') {
        throw new HttpException('Super admin not found', HttpStatus.NOT_FOUND);
      }
      throw new HttpException(
        'Failed to activate super admin',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Patch(':id/deactivate')
  async deactivate(@Param('id') id: string): Promise<SuperAdmin> {
    try {
      return await this.superAdminService.deactivate(id);
    } catch (error) {
      if (error.message === 'SuperAdmin not found') {
        throw new HttpException('Super admin not found', HttpStatus.NOT_FOUND);
      }
      throw new HttpException(
        'Failed to deactivate super admin',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('email/:email')
  async findByEmail(@Param('email') email: string): Promise<SuperAdmin> {
    try {
      const superAdmin = await this.superAdminService.findByEmail(email);
      if (!superAdmin) {
        throw new HttpException('Super admin not found', HttpStatus.NOT_FOUND);
      }
      return superAdmin;
    } catch (error) {
      if (error.status === HttpStatus.NOT_FOUND) throw error;
      throw new HttpException(
        'Failed to fetch super admin',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
