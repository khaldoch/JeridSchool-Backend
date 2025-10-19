import { randomUUID } from 'crypto';

// Fix for @nestjs/schedule crypto issue - MUST be before other imports
if (!globalThis.crypto?.randomUUID) {
  if (!globalThis.crypto) {
    (globalThis as any).crypto = {};
  }
  (globalThis as any).crypto.randomUUID = randomUUID;
}

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { Logger, ValidationPipe } from '@nestjs/common';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { Reflector } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

class CustomIoAdapter extends IoAdapter {
  createIOServer(port: number, options?: any): any {
    const corsOrigins = true; // Allow all origins
    const server = super.createIOServer(port, {
      ...options,
      cors: {
        origin: corsOrigins,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        credentials: true,
        allowedHeaders: [
          'Content-Type',
          'Accept',
          'Authorization',
          'Cache-Control',
          'Origin',
          'X-Requested-With',
          'X-CSRF-Token',
        ],
        preflightContinue: false,
      },
      allowEIO3: true, // Allow Engine.IO version 3 (for compatibility)
    });
    return server;
  }
}

async function bootstrap() {
  // Configure global logging levels
  const logger = new Logger('Bootstrap');

  // Create the application with custom logging configuration
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    cors: false, // Disable default CORS to use custom configuration
    logger: ['error', 'warn', 'log'], // Only log errors, warnings, and important info
  });

  // Serve static files from the public directory
  app.useStaticAssets(join(__dirname, '..', 'public'));
  
  // Serve uploaded files
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
  });

  // Apply global JWT guard with public decorator support
  const reflector = app.get(Reflector);
  app.useGlobalGuards(new JwtAuthGuard(reflector));

  // Apply global validation pipe with transformation
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true, // Enable automatic transformation of payloads to DTO types
      whitelist: true, // Strip properties not defined in the DTO
      forbidNonWhitelisted: true, // Throw error if extra properties are sent
      forbidUnknownValues: false, // Allow unknown values for better compatibility
    }),
  );

  // Create Swagger configuration
  const config = new DocumentBuilder()
    .setTitle('NEXT Vision JeridSchool API Documentation')
    .setDescription(
      'API documentation for the NEXT Vision JeridSchool platform, including the Smart Attendance System',
    )
    .setVersion('1.0')
    .addTag('users', 'User management endpoints')
    .addTag('chat', 'Chat-related endpoints')
    .addTag('Sessions', 'Session management endpoints')
    .addTag('Admin Sessions', 'Admin-specific session management endpoints')
    .addBearerAuth()
    .build();

  // Enable CORS for all origins
  app.enableCors({
    origin: true, // Allow all origins - this is the simplest fix for now
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true, // Include this if your frontend sends cookies
    allowedHeaders:
      'Content-Type, Accept, Authorization, Cache-Control, Origin, X-Requested-With, X-CSRF-Token',
    exposedHeaders: 'Content-Range, X-Content-Range',
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  // Use custom WebSocket adapter with CORS settings
  app.useWebSocketAdapter(new CustomIoAdapter(app));

  // Create Swagger document
  const document = SwaggerModule.createDocument(app, config);

  // Setup Swagger UI
  SwaggerModule.setup('api', app, document);

  await app.listen(process.env.PORT ?? 3000);
  logger.log(`Application is running on: ${await app.getUrl()}`);
}

bootstrap();
