// src/database/typeorm.config.ts
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';

export const typeOrmConfig = (
  configService: ConfigService,
): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: configService.get<string>('DB_HOST', 'localhost'),
  port: parseInt(configService.get<string>('DB_PORT', '5432'), 10),
  username: configService.get<string>('DB_USERNAME'),
  password: configService.get<string>('DB_PASSWORD'),
  database: configService.get<string>('DB_NAME'),
  entities: [__dirname + '/../**/*.entity.{ts,js}'],
  migrations: [__dirname + '/../migrations/*.{ts,js}'],
  migrationsRun: true, // Automatically run migrations on startup
  autoLoadEntities: true,
  synchronize: configService.get<string>('NODE_ENV') === 'development', // Only synchronize in development
  logging:
    configService.get<string>('NODE_ENV') === 'development' ? ['error'] : false, // Only log errors in development, disable in production
  ssl:
    configService.get<string>('DB_SSL') === 'true'
      ? {
          rejectUnauthorized: false,
          requestCert: true,
        }
      : false,
});
