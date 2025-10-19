import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  UnauthorizedException,
  Query,
  BadRequestException,
  HttpCode,
  HttpStatus,
  Ip,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { B2CClientService } from './b2c-client.service';
import { CreateB2CClientDto } from './dto/create-b2c-client.dto';
import { UpdateB2CClientDto } from './dto/update-b2c-client.dto';
import { B2CClient } from './entities/b2c-client.entity';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { AuthGuard } from '@nestjs/passport';
import { Role } from '@/auth/enums/role.enum';
import { RequestWithUser } from '@/auth/middleware/user-info.middleware';
import { Public } from '@/auth/decorators/public.decorator';
import { CaptchaService } from '@/common/services/captcha.service';

@ApiTags('B2C Clients')
@Controller('b2c-client')
export class B2CClientController {
  constructor(
    private readonly b2cClientService: B2CClientService,
    private readonly captchaService: CaptchaService,
  ) {}

  @Get('search-by-name')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.ADMIN, Role.TEACHER)
  @ApiOperation({
    summary: 'Search for B2C clients by name within the establishment',
  })
  @ApiQuery({ name: 'term', required: true, description: 'Search term' })
  async searchUsers(
    @Query('term') term: string,
    @Request() req: RequestWithUser,
  ) {
    console.log(`GET /b2c-client/search-by-name called with term: ${term}`); // Debug log
    if (!term || term.trim() === '') {
      return []; // Return empty array for invalid input
    }

    // Get the establishment ID from the user's context
    let etablissementId = null;

    // For ADMIN, use their etablissementId
    if (req.user.role === Role.ADMIN) {
      etablissementId = req.user.etablissementId;
      if (!etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
    }
    // For TEACHER, use their etablissementId
    else if (req.user.role === Role.TEACHER) {
      etablissementId = req.user.etablissementId;
      if (!etablissementId) {
        throw new BadRequestException(
          'Teacher user is not associated with an establishment. Please contact an Admin to assign you to an establishment.',
        );
      }
    }
    // For SUPER_ADMIN, check if they have an etablissementId in their user object
    else if (req.user.role === Role.SUPER_ADMIN) {
      const etablissements = (req.user as any).etablissements || [];
      if (Array.isArray(etablissements) && etablissements.length > 0) {
        etablissementId = etablissements[0].id;
      }
    }

    const b2cClients = await this.b2cClientService.searchByName(
      term,
      etablissementId,
    );
    console.log('Search results:', b2cClients); // Debug the results
    return b2cClients;
  }

  @Get(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.ADMIN, Role.TEACHER, Role.B2C_CLIENT, Role.PARENT)
  @ApiOperation({ summary: 'Get a B2C client by id' })
  @ApiParam({
    name: 'id',
    description: 'B2C Client ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Return the B2C client',
    type: B2CClient,
  })
  async findOne(@Param('id') id: string, @Request() req: RequestWithUser) {
    // Check if the user is authorized to access this B2C client
    if (req.user.role === Role.B2C_CLIENT && req.user.id !== id) {
      throw new UnauthorizedException(
        'You are not authorized to access this B2C client',
      );
    }

    // B2C clients are not associated with parents anymore

    return this.b2cClientService.findOne(id);
  }

  @Post()
  // @UseGuards(AuthGuard('jwt'), RolesGuard)
  @ApiOperation({ summary: 'Create a new B2C client (Admin only)' })
  @ApiBody({ type: CreateB2CClientDto })
  @ApiResponse({
    status: 201,
    description: 'B2C client successfully created',
    type: B2CClient,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request or validation error',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 400 },
        error: { type: 'string', example: 'Bad Request' },
        message: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              field: { type: 'string', example: 'email' },
              message: {
                type: 'string',
                example: 'B2C client with this email already exists',
              },
            },
          },
        },
      },
    },
  })
  create(
    @Body() createB2CClientDto: CreateB2CClientDto,
    @Request() req: RequestWithUser,
  ) {
    createB2CClientDto.etablissementId = 'ac32b3ce-106b-4c57-a840-69d530479171';
    createB2CClientDto.createdBy = req.user.id;
    return this.b2cClientService.create(createB2CClientDto);
  }

  @Post('dev-register')
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Register a new B2C client (Development only)',
    description:
      'Development endpoint for B2C client registration without captcha',
  })
  async devRegister(@Body() createB2CClientDto: CreateB2CClientDto) {
    // Only allow in development mode
    if (process.env.NODE_ENV !== 'development') {
      throw new BadRequestException(
        'This endpoint is only available in development mode',
      );
    }

    try {
      console.log('DEV MODE: Registering B2C client with data:', {
        ...createB2CClientDto,
        password: '[REDACTED]',
      });

      // Set the default establishment ID
      createB2CClientDto.etablissementId =
        'ac32b3ce-106b-4c57-a840-69d530479171';

      // Set a system creator ID
      createB2CClientDto.createdBy = 'system';

      // Force a valid captcha token for development
      createB2CClientDto.captchaToken = 'bypass-captcha-for-testing';

      // Create the B2C client
      const b2cClient = await this.b2cClientService.create(createB2CClientDto);

      return {
        success: true,
        message: 'B2C client registration successful (DEV MODE)',
        user: b2cClient,
      };
    } catch (error) {
      console.error('B2C client registration error (DEV MODE):', error);
      if (error.code === '23505') {
        // PostgreSQL unique constraint violation code
        throw new BadRequestException('Email already exists');
      }
      throw new BadRequestException(`Registration failed: ${error.message}`);
    }
  }

  @Post('verify-captcha')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify a Cloudflare Turnstile captcha token (Debug)',
    description: 'Debug endpoint to verify a captcha token',
  })
  async verifyCaptcha(@Body() body: { token: string }, @Ip() ip: string) {
    const token = body.token;

    if (!token) {
      return {
        success: false,
        message: 'No token provided',
      };
    }

    try {
      // Validate the token
      const isValid = await this.captchaService.validateTurnstileToken(
        token,
        ip,
      );

      if (isValid) {
        return {
          success: true,
          message: 'Token verified successfully',
        };
      } else {
        return {
          success: false,
          message: 'Invalid token. Please try again.',
        };
      }
    } catch (error) {
      console.error('Error in verify-captcha endpoint:', error.message);
      return {
        success: false,
        message: 'Error verifying token. Please try again.',
      };
    }
  }

  @Post('register')
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Register a new B2C client (Public)',
    description:
      'Public endpoint for B2C client registration that does not require authentication',
  })
  @ApiBody({ type: CreateB2CClientDto })
  @ApiResponse({
    status: 201,
    description: 'B2C client successfully registered',
    type: B2CClient,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request or validation error',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 400 },
        error: { type: 'string', example: 'Bad Request' },
        message: { type: 'string', example: 'Email already exists' },
      },
    },
  })
  async register(
    @Body() createB2CClientDto: CreateB2CClientDto,
    @Ip() ip: string,
  ) {
    try {
      console.log('Registering B2C client with data:', {
        ...createB2CClientDto,
        password: '[REDACTED]',
        captchaToken: createB2CClientDto.captchaToken
          ? `${createB2CClientDto.captchaToken.substring(0, 10)}...`
          : 'none',
      });

      // Validate the captcha token
      try {
        // Always validate in production
        const isCaptchaValid = await this.captchaService.validateTurnstileToken(
          createB2CClientDto.captchaToken,
          ip,
        );

        if (!isCaptchaValid) {
          throw new BadRequestException(
            'Captcha verification failed. Please complete the captcha correctly and try again.',
          );
        }
      } catch (error) {
        console.error('Captcha validation error:', error.message);
        throw new BadRequestException(
          'Captcha verification failed. Please refresh the page and try again.',
        );
      }

      // Set the default establishment ID
      createB2CClientDto.etablissementId =
        'ac32b3ce-106b-4c57-a840-69d530479171';

      // Set a system creator ID
      createB2CClientDto.createdBy = 'system';

      // Create the B2C client
      const b2cClient = await this.b2cClientService.create(createB2CClientDto);

      return {
        success: true,
        message: 'B2C client registration successful',
        user: b2cClient,
      };
    } catch (error) {
      console.error('B2C client registration error:', error);
      if (error.code === '23505') {
        // PostgreSQL unique constraint violation code
        throw new BadRequestException('Email already exists');
      }
      throw new BadRequestException(`Registration failed: ${error.message}`);
    }
  }

  @Get('profile')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.B2C_CLIENT)
  @ApiOperation({ summary: 'Get current B2C client profile' })
  @ApiResponse({
    status: 200,
    description: 'Return the current B2C client profile',
    type: B2CClient,
  })
  async getProfile(@Request() req: RequestWithUser) {
    return this.b2cClientService.findOne(req.user.id);
  }

  @Get()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get all B2C clients' })
  @ApiResponse({
    status: 200,
    description: 'Return all B2C clients',
    type: [B2CClient],
  })
  findAll(@Request() req: RequestWithUser) {
    // For ADMIN role, only return B2C clients from their establishment
    if (req.user.role === Role.ADMIN) {
      if (!req.user.etablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      return this.b2cClientService.findAll(req.user.etablissementId);
    }

    // For SUPER_ADMIN, return all B2C clients
    return this.b2cClientService.findAll();
  }

  @Patch(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.ADMIN, Role.B2C_CLIENT)
  @ApiOperation({ summary: 'Update a B2C client' })
  @ApiParam({
    name: 'id',
    description: 'B2C Client ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiBody({ type: UpdateB2CClientDto })
  @ApiResponse({
    status: 200,
    description: 'B2C client successfully updated',
    type: B2CClient,
  })
  async update(
    @Param('id') id: string,
    @Body() updateB2CClientDto: UpdateB2CClientDto,
    @Request() req: RequestWithUser,
  ) {
    // Check if the user is authorized to update this B2C client
    if (req.user.role === Role.B2C_CLIENT && req.user.id !== id) {
      throw new UnauthorizedException(
        'You are not authorized to update this B2C client',
      );
    }

    // For B2C_CLIENT role, restrict what they can update
    if (req.user.role === Role.B2C_CLIENT) {
      // Only allow updating certain fields
      const allowedFields = [
        'firstname',
        'lastname',
        'password',
        'email',
        'gender',
        'birthday',
        'address',
        'phone',
        'avatar',
      ];

      // Filter out disallowed fields
      Object.keys(updateB2CClientDto).forEach((key) => {
        if (!allowedFields.includes(key)) {
          delete updateB2CClientDto[key];
        }
      });
    }

    updateB2CClientDto.updatedBy = req.user.id;
    return this.b2cClientService.update(id, updateB2CClientDto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete a B2C client' })
  @ApiParam({
    name: 'id',
    description: 'B2C Client ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({ status: 200, description: 'B2C client successfully deleted' })
  @ApiResponse({ status: 404, description: 'B2C client not found' })
  async remove(@Param('id') id: string, @Request() req: RequestWithUser) {
    // Check if the admin has an establishment ID
    if (!req.user.etablissementId) {
      throw new BadRequestException(
        'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
      );
    }

    // Check if the B2C client belongs to the admin's establishment
    const b2cClient = await this.b2cClientService.findOne(id);
    if (b2cClient.etablissementId !== req.user.etablissementId) {
      throw new UnauthorizedException(
        'You are not authorized to delete this B2C client',
      );
    }

    await this.b2cClientService.remove(id);
    return { message: 'B2C client successfully deleted' };
  }
}
