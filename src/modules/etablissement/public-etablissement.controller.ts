import { Controller, Get, Param, NotFoundException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { EtablissementService } from './etablissement.service';
import { Etablissement } from './entities/etablissement.entity';
import { PublicEtablissementInfoDto } from './dto/public-etablissement-info.dto';
import { Public } from '@/auth/decorators/public.decorator';

@ApiTags('Public Establishments')
@Controller('public/etablissement')
export class PublicEtablissementController {
  constructor(private readonly etablissementService: EtablissementService) {}

  @Get('url/:url')
  @Public()
  @ApiOperation({ summary: 'Get establishment by URL (Public)' })
  @ApiResponse({
    status: 200,
    description: 'Return the establishment by URL.',
    type: Etablissement,
  })
  @ApiResponse({ status: 404, description: 'Establishment not found.' })
  async findByUrl(@Param('url') url: string): Promise<Etablissement> {
    console.log(`[DEBUG] Public Controller: Received request for URL: ${url}`);

    if (!url || url.trim() === '') {
      console.log('[DEBUG] Public Controller: Empty URL parameter');
      throw new NotFoundException(
        'URL parameter is required and cannot be empty',
      );
    }

    try {
      console.log(
        `[DEBUG] Public Controller: Calling service with URL: ${url}`,
      );
      const result = await this.etablissementService.findByUrl(url);

      // Only return active establishments
      if (!result.isActive) {
        console.log(
          `[DEBUG] Public Controller: Found inactive establishment: ${result.name}`,
        );
        throw new NotFoundException(
          `Establishment with URL "${url}" exists but is not active`,
        );
      }

      console.log(
        `[DEBUG] Public Controller: Successfully found active establishment: ${result.name}`,
      );
      return result;
    } catch (error) {
      console.error(
        `[DEBUG] Public Controller: Error finding establishment with URL "${url}":`,
        error.message,
      );
      console.error('[DEBUG] Public Controller: Full error:', error);

      // Rethrow with a clearer message
      if (error instanceof NotFoundException) {
        throw error;
      }

      throw new NotFoundException(
        `Establishment with URL "${url}" not found or is not accessible`,
      );
    }
  }

  @Get('info/:id')
  @Public()
  @ApiOperation({ summary: 'Get establishment name and logo by ID (Public)' })
  @ApiResponse({
    status: 200,
    description: 'Return the establishment name and logo.',
    type: PublicEtablissementInfoDto,
  })
  @ApiResponse({ status: 404, description: 'Establishment not found.' })
  async getPublicInfo(
    @Param('id') id: string,
  ): Promise<PublicEtablissementInfoDto> {
    try {
      return await this.etablissementService.getPublicInfo(id);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new NotFoundException(
        `Establishment with ID "${id}" not found or is not accessible`,
      );
    }
  }

  @Get('info-by-url/:url')
  @Public()
  @ApiOperation({ summary: 'Get establishment name and logo by URL (Public)' })
  @ApiResponse({
    status: 200,
    description: 'Return the establishment name and logo.',
    type: PublicEtablissementInfoDto,
  })
  @ApiResponse({ status: 404, description: 'Establishment not found.' })
  async getPublicInfoByUrl(
    @Param('url') url: string,
  ): Promise<PublicEtablissementInfoDto> {
    try {
      return await this.etablissementService.getPublicInfoByUrl(url);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new NotFoundException(
        `Establishment with URL "${url}" not found or is not accessible`,
      );
    }
  }
}
