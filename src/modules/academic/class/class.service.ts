import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateClassDto } from './dto/create-class.dto';
import { UpdateClassDto } from './dto/update-class.dto';
import { Class } from './entities/class.entity';
import { Grade } from '../grade/entities/grade.entity';
import { TeacherProfile } from '../../user-managment/teacher/entities/teacher-profile.entity';
import { UserEntity } from '../../../gloabal/UserEntity';
import { Etablissement } from '../../etablissement/entities/etablissement.entity';
import { Role } from '../../../auth/enums/role.enum';

@Injectable()
export class ClassService {
  constructor(
    @InjectRepository(Class)
    private readonly classRepository: Repository<Class>,
    @InjectRepository(Grade)
    private readonly gradeRepository: Repository<Grade>,
    @InjectRepository(TeacherProfile)
    private readonly teacherProfileRepository: Repository<TeacherProfile>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(Etablissement)
    private readonly etablissementRepository: Repository<Etablissement>,
  ) {}

  async create(
    createClassDto: CreateClassDto,
    etablissementId?: string,
  ): Promise<Class> {
    try {
      console.log('Creating class with data:', createClassDto);

      // Add the etablissementId from the user's context if provided
      if (etablissementId) {
        // Verify that the establishment exists
        const etablissement = await this.etablissementRepository.findOne({
          where: { id: etablissementId },
        });

        if (!etablissement) {
          console.error(`Establishment with ID ${etablissementId} not found`);
          throw new BadRequestException(
            `Establishment with ID ${etablissementId} not found`,
          );
        }

        createClassDto.etablissementId = etablissementId;
      }

      try {
        // Check if the grade exists
        const grade = await this.gradeRepository.findOne({
          where: { id: createClassDto.gradeId },
        });
        if (!grade) {
          console.error(`Grade with ID ${createClassDto.gradeId} not found`);
          throw new NotFoundException(
            `Grade with ID ${createClassDto.gradeId} not found`,
          );
        }

        // Check if the supervisor (teacher) exists
        // First check if the user exists and is a teacher
        const user = await this.userRepository.findOne({
          where: {
            id: createClassDto.supervisorId,
            role: Role.TEACHER,
          },
        });

        if (!user) {
          console.error(
            `Teacher with ID ${createClassDto.supervisorId} not found or is not a teacher`,
          );
          throw new NotFoundException(
            `Teacher with ID ${createClassDto.supervisorId} not found or is not a teacher`,
          );
        }

        // Then check if the teacher profile exists
        const teacherProfile = await this.teacherProfileRepository.findOne({
          where: { userId: createClassDto.supervisorId },
        });

        if (!teacherProfile) {
          console.error(
            `Teacher profile for ID ${createClassDto.supervisorId} not found`,
          );
          throw new NotFoundException(
            `Teacher profile for ID ${createClassDto.supervisorId} not found`,
          );
        }

        // Create the class entity
        const newClass = this.classRepository.create({
          name: createClassDto.name,
          gradeId: createClassDto.gradeId,
          supervisorId: createClassDto.supervisorId,
          etablissementId: createClassDto.etablissementId,
          createdBy: createClassDto.createdBy || 'admin', // Default to 'admin' if not provided
        });

        console.log('Class entity created:', newClass);

        try {
          // Save the class to the database
          const savedClass = await this.classRepository.save(newClass);
          console.log('Class saved successfully:', savedClass);
          return savedClass;
        } catch (dbError) {
          // If the error is about the table not existing, create the table and try again
          if (
            dbError.message &&
            dbError.message.includes('relation "class" does not exist')
          ) {
            console.error('Class table does not exist. Creating table...');

            try {
              // Create or update the class table
              await this.classRepository.query(`
                -- gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required);

                -- Check if table exists
                DO $$
                BEGIN
                  -- Create table if it doesn't exist
                  IF NOT EXISTS (
                    SELECT 1 FROM information_schema.tables
                    WHERE table_name = 'class'
                  ) THEN
                    CREATE TABLE "class" (
                      "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                      "name" character varying NOT NULL,
                      "gradeId" uuid,
                      "supervisorId" uuid,
                      "etablissementId" uuid,
                      "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                      "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                      "createdBy" character varying,
                      "updatedBy" character varying,
                      CONSTRAINT "PK_class" PRIMARY KEY ("id")
                    );
                  ELSE
                    -- Table exists, check if columns exist and add them if they don't

                    -- Check if gradeId column exists
                    IF NOT EXISTS (
                      SELECT 1 FROM information_schema.columns
                      WHERE table_name = 'class' AND column_name = 'gradeId'
                    ) THEN
                      ALTER TABLE "class" ADD COLUMN "gradeId" uuid;
                    END IF;

                    -- Check if supervisorId column exists
                    IF NOT EXISTS (
                      SELECT 1 FROM information_schema.columns
                      WHERE table_name = 'class' AND column_name = 'supervisorId'
                    ) THEN
                      ALTER TABLE "class" ADD COLUMN "supervisorId" uuid;
                    END IF;

                    -- Check if etablissementId column exists
                    IF NOT EXISTS (
                      SELECT 1 FROM information_schema.columns
                      WHERE table_name = 'class' AND column_name = 'etablissementId'
                    ) THEN
                      ALTER TABLE "class" ADD COLUMN "etablissementId" uuid;
                    END IF;

                    -- Check if createdBy column exists
                    IF NOT EXISTS (
                      SELECT 1 FROM information_schema.columns
                      WHERE table_name = 'class' AND column_name = 'createdBy'
                    ) THEN
                      ALTER TABLE "class" ADD COLUMN "createdBy" character varying;
                    END IF;

                    -- Check if updatedBy column exists
                    IF NOT EXISTS (
                      SELECT 1 FROM information_schema.columns
                      WHERE table_name = 'class' AND column_name = 'updatedBy'
                    ) THEN
                      ALTER TABLE "class" ADD COLUMN "updatedBy" character varying;
                    END IF;
                  END IF;

                  -- Add foreign key constraints if they don't exist
                  IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'FK_class_grade'
                    AND table_name = 'class'
                  ) THEN
                    ALTER TABLE "class"
                    ADD CONSTRAINT "FK_class_grade"
                    FOREIGN KEY ("gradeId")
                    REFERENCES "grade"("id")
                    ON DELETE SET NULL;
                  END IF;

                  IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'FK_class_etablissement'
                    AND table_name = 'class'
                  ) THEN
                    ALTER TABLE "class"
                    ADD CONSTRAINT "FK_class_etablissement"
                    FOREIGN KEY ("etablissementId")
                    REFERENCES "etablissement"("id")
                    ON DELETE CASCADE;
                  END IF;
                END $$;
              `);

              console.log(
                'Class table created successfully. Trying to save again...',
              );

              // Try to save again
              const newClassRetry = this.classRepository.create({
                name: createClassDto.name,
                gradeId: createClassDto.gradeId,
                supervisorId: createClassDto.supervisorId,
                etablissementId: createClassDto.etablissementId,
                createdBy: createClassDto.createdBy || 'admin',
              });

              const savedClass = await this.classRepository.save(newClassRetry);
              console.log(
                'Class saved successfully after creating table:',
                savedClass,
              );
              return savedClass;
            } catch (createTableError) {
              console.error(
                `Error creating class table: ${createTableError.message}`,
                createTableError.stack,
              );
              throw new BadRequestException(
                `Failed to create class table: ${createTableError.message}`,
              );
            }
          } else {
            // If it's a different error, rethrow it
            console.error(
              `Error saving class: ${dbError.message}`,
              dbError.stack,
            );
            throw dbError;
          }
        }
      } catch (validationError) {
        console.error(
          `Validation error: ${validationError.message}`,
          validationError.stack,
        );
        throw validationError;
      }
    } catch (error) {
      console.error(`Error creating class: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException(`Failed to create class: ${error.message}`);
    }
  }

  async findAll(etablissementId?: string): Promise<Class[]> {
    try {
      console.log(
        `Finding all classes with etablissementId: ${etablissementId || 'none'}`,
      );

      // Create a simple query without relations to avoid errors
      const queryOptions: any = {};

      // If etablissementId is provided, filter by it
      if (etablissementId) {
        queryOptions.where = { etablissementId };
      }

      try {
        const classes = await this.classRepository.find(queryOptions);
        console.log(`Found ${classes.length} classes`);
        return classes;
      } catch (dbError) {
        // If the error is about the table not existing, create the table
        if (
          dbError.message &&
          dbError.message.includes('relation "class" does not exist')
        ) {
          console.error('Class table does not exist. Creating table...');

          try {
            // Create or update the class table
            await this.classRepository.query(`
              -- gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required);

              -- Check if table exists
              DO $$
              BEGIN
                -- Create table if it doesn't exist
                IF NOT EXISTS (
                  SELECT 1 FROM information_schema.tables
                  WHERE table_name = 'class'
                ) THEN
                  CREATE TABLE "class" (
                    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                    "name" character varying NOT NULL,
                    "gradeId" uuid,
                    "supervisorId" uuid,
                    "etablissementId" uuid,
                    "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "createdBy" character varying,
                    "updatedBy" character varying,
                    CONSTRAINT "PK_class" PRIMARY KEY ("id")
                  );
                ELSE
                  -- Table exists, check if columns exist and add them if they don't

                  -- Check if gradeId column exists
                  IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'class' AND column_name = 'gradeId'
                  ) THEN
                    ALTER TABLE "class" ADD COLUMN "gradeId" uuid;
                  END IF;

                  -- Check if supervisorId column exists
                  IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'class' AND column_name = 'supervisorId'
                  ) THEN
                    ALTER TABLE "class" ADD COLUMN "supervisorId" uuid;
                  END IF;

                  -- Check if etablissementId column exists
                  IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'class' AND column_name = 'etablissementId'
                  ) THEN
                    ALTER TABLE "class" ADD COLUMN "etablissementId" uuid;
                  END IF;

                  -- Check if createdBy column exists
                  IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'class' AND column_name = 'createdBy'
                  ) THEN
                    ALTER TABLE "class" ADD COLUMN "createdBy" character varying;
                  END IF;

                  -- Check if updatedBy column exists
                  IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'class' AND column_name = 'updatedBy'
                  ) THEN
                    ALTER TABLE "class" ADD COLUMN "updatedBy" character varying;
                  END IF;
                END IF;

                -- Add foreign key constraints if they don't exist
                IF NOT EXISTS (
                  SELECT 1 FROM information_schema.table_constraints
                  WHERE constraint_name = 'FK_class_grade'
                  AND table_name = 'class'
                ) THEN
                  ALTER TABLE "class"
                  ADD CONSTRAINT "FK_class_grade"
                  FOREIGN KEY ("gradeId")
                  REFERENCES "grade"("id")
                  ON DELETE SET NULL;
                END IF;

                IF NOT EXISTS (
                  SELECT 1 FROM information_schema.table_constraints
                  WHERE constraint_name = 'FK_class_etablissement'
                  AND table_name = 'class'
                ) THEN
                  ALTER TABLE "class"
                  ADD CONSTRAINT "FK_class_etablissement"
                  FOREIGN KEY ("etablissementId")
                  REFERENCES "etablissement"("id")
                  ON DELETE CASCADE;
                END IF;
              END $$;
            `);

            console.log(
              'Class table created successfully. Trying to find classes again...',
            );

            // Try to find classes again
            const classes = await this.classRepository.find(queryOptions);
            console.log(`Found ${classes.length} classes after creating table`);
            return classes;
          } catch (createTableError) {
            console.error(
              `Error creating class table: ${createTableError.message}`,
              createTableError.stack,
            );
            return [];
          }
        } else {
          // If it's a different error, log it and return empty array
          console.error(
            `Database error in findAll classes: ${dbError.message}`,
            dbError.stack,
          );
          return [];
        }
      }
    } catch (error) {
      console.error(`Error in findAll classes: ${error.message}`, error.stack);
      // Return empty array instead of throwing an error
      return [];
    }
  }

  async findOne(id: string, etablissementId?: string): Promise<Class> {
    try {
      console.log(
        `Finding class with id: ${id}, etablissementId: ${etablissementId || 'none'}`,
      );

      const whereClause: any = { id };

      // If etablissementId is provided, add it to the where clause
      if (etablissementId) {
        whereClause.etablissementId = etablissementId;
      }

      // Create a simple query without relations to avoid errors
      const queryOptions: any = {
        where: whereClause,
      };

      try {
        const classEntity = await this.classRepository.findOne(queryOptions);

        if (!classEntity) {
          throw new NotFoundException(`Class with ID ${id} not found`);
        }

        return classEntity;
      } catch (dbError) {
        // If the error is about the table not existing, create the table
        if (
          dbError.message &&
          dbError.message.includes('relation "class" does not exist')
        ) {
          console.error('Class table does not exist. Creating table...');

          try {
            // Create or update the class table
            await this.classRepository.query(`
              -- gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required);

              -- Check if table exists
              DO $$
              BEGIN
                -- Create table if it doesn't exist
                IF NOT EXISTS (
                  SELECT 1 FROM information_schema.tables
                  WHERE table_name = 'class'
                ) THEN
                  CREATE TABLE "class" (
                    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                    "name" character varying NOT NULL,
                    "gradeId" uuid,
                    "supervisorId" uuid,
                    "etablissementId" uuid,
                    "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "createdBy" character varying,
                    "updatedBy" character varying,
                    CONSTRAINT "PK_class" PRIMARY KEY ("id")
                  );
                ELSE
                  -- Table exists, check if columns exist and add them if they don't

                  -- Check if gradeId column exists
                  IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'class' AND column_name = 'gradeId'
                  ) THEN
                    ALTER TABLE "class" ADD COLUMN "gradeId" uuid;
                  END IF;

                  -- Check if supervisorId column exists
                  IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'class' AND column_name = 'supervisorId'
                  ) THEN
                    ALTER TABLE "class" ADD COLUMN "supervisorId" uuid;
                  END IF;

                  -- Check if etablissementId column exists
                  IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'class' AND column_name = 'etablissementId'
                  ) THEN
                    ALTER TABLE "class" ADD COLUMN "etablissementId" uuid;
                  END IF;

                  -- Check if createdBy column exists
                  IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'class' AND column_name = 'createdBy'
                  ) THEN
                    ALTER TABLE "class" ADD COLUMN "createdBy" character varying;
                  END IF;

                  -- Check if updatedBy column exists
                  IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'class' AND column_name = 'updatedBy'
                  ) THEN
                    ALTER TABLE "class" ADD COLUMN "updatedBy" character varying;
                  END IF;
                END IF;

                -- Add foreign key constraints if they don't exist
                IF NOT EXISTS (
                  SELECT 1 FROM information_schema.table_constraints
                  WHERE constraint_name = 'FK_class_grade'
                  AND table_name = 'class'
                ) THEN
                  ALTER TABLE "class"
                  ADD CONSTRAINT "FK_class_grade"
                  FOREIGN KEY ("gradeId")
                  REFERENCES "grade"("id")
                  ON DELETE SET NULL;
                END IF;

                IF NOT EXISTS (
                  SELECT 1 FROM information_schema.table_constraints
                  WHERE constraint_name = 'FK_class_etablissement'
                  AND table_name = 'class'
                ) THEN
                  ALTER TABLE "class"
                  ADD CONSTRAINT "FK_class_etablissement"
                  FOREIGN KEY ("etablissementId")
                  REFERENCES "etablissement"("id")
                  ON DELETE CASCADE;
                END IF;
              END $$;
            `);

            console.log(
              'Class table created successfully. Trying to find class again...',
            );

            // Try to find class again
            const classEntity =
              await this.classRepository.findOne(queryOptions);

            if (!classEntity) {
              throw new NotFoundException(`Class with ID ${id} not found`);
            }

            return classEntity;
          } catch (createTableError) {
            console.error(
              `Error creating class table: ${createTableError.message}`,
              createTableError.stack,
            );
            throw new NotFoundException(
              `Class with ID ${id} not found: ${createTableError.message}`,
            );
          }
        } else {
          // If it's a different error, rethrow it
          console.error(
            `Error finding class: ${dbError.message}`,
            dbError.stack,
          );
          throw dbError;
        }
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      console.error(`Error finding class: ${error.message}`, error.stack);
      throw new NotFoundException(
        `Class with ID ${id} not found: ${error.message}`,
      );
    }
  }

  async update(
    id: string,
    updateClassDto: UpdateClassDto,
    etablissementId?: string,
  ): Promise<Class> {
    // Find the class, optionally filtering by etablissementId
    const classEntity = await this.findOne(id, etablissementId);

    // Update class properties if provided
    if (updateClassDto.name) {
      classEntity.name = updateClassDto.name;
    }
    if (updateClassDto.gradeId) {
      const grade = await this.gradeRepository.findOne({
        where: { id: updateClassDto.gradeId },
      });
      if (!grade) {
        throw new NotFoundException(
          `Grade with ID ${updateClassDto.gradeId} not found`,
        );
      }
      classEntity.gradeId = updateClassDto.gradeId;
    }
    if (updateClassDto.supervisorId) {
      // First check if the user exists and is a teacher
      const user = await this.userRepository.findOne({
        where: {
          id: updateClassDto.supervisorId,
          role: Role.TEACHER,
        },
      });

      if (!user) {
        throw new NotFoundException(
          `Teacher with ID ${updateClassDto.supervisorId} not found or is not a teacher`,
        );
      }

      // Then check if the teacher profile exists
      const teacherProfile = await this.teacherProfileRepository.findOne({
        where: { userId: updateClassDto.supervisorId },
      });

      if (!teacherProfile) {
        throw new NotFoundException(
          `Teacher profile for ID ${updateClassDto.supervisorId} not found`,
        );
      }

      classEntity.supervisorId = updateClassDto.supervisorId;
    }

    // If etablissementId is provided from middleware, use it
    if (etablissementId && !classEntity.etablissementId) {
      classEntity.etablissementId = etablissementId;
    } else if (updateClassDto.etablissementId) {
      // Verify that the establishment exists
      const etablissement = await this.etablissementRepository.findOne({
        where: { id: updateClassDto.etablissementId },
      });
      if (!etablissement) {
        throw new BadRequestException(
          `Establishment with ID ${updateClassDto.etablissementId} not found`,
        );
      }
      classEntity.etablissementId = updateClassDto.etablissementId;
    }

    // Save the updated class
    return this.classRepository.save(classEntity);
  }

  async remove(id: string, etablissementId?: string): Promise<void> {
    // Find the class, optionally filtering by etablissementId
    const classEntity = await this.findOne(id, etablissementId);
    await this.classRepository.remove(classEntity);
  }
}
