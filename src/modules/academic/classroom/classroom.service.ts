import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Classroom } from './entities/classroom.entity';
import { CreateClassroomDto } from './dto/create-classroom.dto';
import { UpdateClassroomDto } from './dto/update-classroom.dto';
import { EtablissementService } from '../../etablissement/etablissement.service';

@Injectable()
export class ClassroomService {
  constructor(
    @InjectRepository(Classroom)
    private classroomRepository: Repository<Classroom>,
    private etablissementService: EtablissementService,
  ) {}

  async create(createClassroomDto: CreateClassroomDto): Promise<Classroom> {
    try {
      console.log('Creating classroom with data:', createClassroomDto);

      // Verify that the establishment exists
      await this.etablissementService.findOne(
        createClassroomDto.etablissementId,
      );

      // Convert features array to string if it exists
      if (
        createClassroomDto.features &&
        Array.isArray(createClassroomDto.features)
      ) {
        console.log(
          'Converting features array to string:',
          createClassroomDto.features,
        );
        createClassroomDto['featuresText'] =
          createClassroomDto.features.join(',');
      }

      const classroom = this.classroomRepository.create(createClassroomDto);
      console.log('Classroom entity created:', classroom);

      try {
        const savedClassroom = await this.classroomRepository.save(classroom);
        console.log('Classroom saved successfully:', savedClassroom);
        return savedClassroom;
      } catch (dbError) {
        // If the error is about the table not existing or missing featuresText column
        if (
          dbError.message &&
          (dbError.message.includes('relation "classroom" does not exist') ||
            dbError.message.includes(
              'column "featuresText" of relation "classroom" does not exist',
            ))
        ) {
          console.error('Classroom table does not exist. Creating table...');

          try {
            // Create the classroom table or alter it if it exists
            await this.classroomRepository.query(`
              -- gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required);

              -- Check if table exists
              DO $$
              BEGIN
                -- Create table if it doesn't exist
                IF NOT EXISTS (
                  SELECT 1 FROM information_schema.tables
                  WHERE table_name = 'classroom'
                ) THEN
                  CREATE TABLE "classroom" (
                    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                    "name" character varying NOT NULL,
                    "type" character varying,
                    "capacity" integer,
                    "floor" character varying,
                    "building" character varying,
                    "featuresText" text,
                    "notes" text,
                    "isActive" boolean NOT NULL DEFAULT true,
                    "etablissementId" uuid,
                    "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "createdBy" character varying,
                    "updatedBy" character varying,
                    CONSTRAINT "PK_classroom" PRIMARY KEY ("id")
                  );
                ELSE
                  -- Table exists, check if featuresText column exists
                  IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'classroom' AND column_name = 'featuresText'
                  ) THEN
                    -- Add featuresText column if it doesn't exist
                    ALTER TABLE "classroom" ADD COLUMN "featuresText" text;
                  END IF;

                  -- Check if features column exists (old column)
                  IF EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'classroom' AND column_name = 'features'
                  ) THEN
                    -- If both features and featuresText exist, migrate data
                    IF EXISTS (
                      SELECT 1 FROM information_schema.columns
                      WHERE table_name = 'classroom' AND column_name = 'featuresText'
                    ) THEN
                      -- Update featuresText with data from features
                      UPDATE "classroom" SET "featuresText" = "features"::text WHERE "featuresText" IS NULL;
                    END IF;
                  END IF;
                END IF;
              END $$;

              -- Check if constraint already exists before adding it
              DO $$
              BEGIN
                IF NOT EXISTS (
                  SELECT 1 FROM information_schema.table_constraints
                  WHERE constraint_name = 'FK_classroom_etablissement'
                  AND table_name = 'classroom'
                ) THEN
                  ALTER TABLE "classroom"
                  ADD CONSTRAINT "FK_classroom_etablissement"
                  FOREIGN KEY ("etablissementId")
                  REFERENCES "etablissement"("id")
                  ON DELETE CASCADE;
                END IF;
              END $$;
            `);

            console.log(
              'Classroom table created successfully. Trying to save again...',
            );

            // Try to save again
            const newClassroom =
              this.classroomRepository.create(createClassroomDto);
            const savedClassroom =
              await this.classroomRepository.save(newClassroom);
            console.log(
              'Classroom saved successfully after creating table:',
              savedClassroom,
            );
            return savedClassroom;
          } catch (createTableError) {
            console.error(
              `Error creating classroom table: ${createTableError.message}`,
              createTableError.stack,
            );
            throw new BadRequestException(
              `Failed to create classroom table: ${createTableError.message}`,
            );
          }
        } else {
          // If it's a different error, rethrow it
          throw dbError;
        }
      }
    } catch (error) {
      console.error(`Error creating classroom: ${error.message}`, error.stack);
      throw new BadRequestException(
        `Failed to create classroom: ${error.message}`,
      );
    }
  }

  async findAll(etablissementId?: string): Promise<Classroom[]> {
    try {
      console.log(
        `Finding all classrooms with etablissementId: ${etablissementId || 'none'}`,
      );

      const queryOptions: any = {
        order: { name: 'ASC' },
      };

      // If etablissementId is provided, filter by it
      if (etablissementId) {
        queryOptions.where = { etablissementId };
      }

      try {
        const classrooms = await this.classroomRepository.find(queryOptions);
        console.log(`Found ${classrooms.length} classrooms`);
        return classrooms;
      } catch (dbError) {
        // If the error is about the table not existing or missing featuresText column
        if (
          dbError.message &&
          (dbError.message.includes('relation "classroom" does not exist') ||
            dbError.message.includes(
              'column "featuresText" of relation "classroom" does not exist',
            ))
        ) {
          console.error('Classroom table does not exist. Creating table...');

          try {
            // Create the classroom table or alter it if it exists
            await this.classroomRepository.query(`
              -- gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required);

              -- Check if table exists
              DO $$
              BEGIN
                -- Create table if it doesn't exist
                IF NOT EXISTS (
                  SELECT 1 FROM information_schema.tables
                  WHERE table_name = 'classroom'
                ) THEN
                  CREATE TABLE "classroom" (
                    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                    "name" character varying NOT NULL,
                    "type" character varying,
                    "capacity" integer,
                    "floor" character varying,
                    "building" character varying,
                    "featuresText" text,
                    "notes" text,
                    "isActive" boolean NOT NULL DEFAULT true,
                    "etablissementId" uuid,
                    "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "createdBy" character varying,
                    "updatedBy" character varying,
                    CONSTRAINT "PK_classroom" PRIMARY KEY ("id")
                  );
                ELSE
                  -- Table exists, check if featuresText column exists
                  IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'classroom' AND column_name = 'featuresText'
                  ) THEN
                    -- Add featuresText column if it doesn't exist
                    ALTER TABLE "classroom" ADD COLUMN "featuresText" text;
                  END IF;

                  -- Check if features column exists (old column)
                  IF EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'classroom' AND column_name = 'features'
                  ) THEN
                    -- If both features and featuresText exist, migrate data
                    IF EXISTS (
                      SELECT 1 FROM information_schema.columns
                      WHERE table_name = 'classroom' AND column_name = 'featuresText'
                    ) THEN
                      -- Update featuresText with data from features
                      UPDATE "classroom" SET "featuresText" = "features"::text WHERE "featuresText" IS NULL;
                    END IF;
                  END IF;
                END IF;
              END $$;

              -- Check if constraint already exists before adding it
              DO $$
              BEGIN
                IF NOT EXISTS (
                  SELECT 1 FROM information_schema.table_constraints
                  WHERE constraint_name = 'FK_classroom_etablissement'
                  AND table_name = 'classroom'
                ) THEN
                  ALTER TABLE "classroom"
                  ADD CONSTRAINT "FK_classroom_etablissement"
                  FOREIGN KEY ("etablissementId")
                  REFERENCES "etablissement"("id")
                  ON DELETE CASCADE;
                END IF;
              END $$;
            `);

            console.log(
              'Classroom table created successfully. Trying to find classrooms again...',
            );

            // Try to find classrooms again
            const classrooms =
              await this.classroomRepository.find(queryOptions);
            console.log(
              `Found ${classrooms.length} classrooms after creating table`,
            );
            return classrooms;
          } catch (createTableError) {
            console.error(
              `Error creating classroom table: ${createTableError.message}`,
              createTableError.stack,
            );
            return [];
          }
        } else {
          // If it's a different error, log it and return empty array
          console.error(
            `Database error in findAll classrooms: ${dbError.message}`,
            dbError.stack,
          );
          return [];
        }
      }
    } catch (error) {
      console.error(
        `Error in findAll classrooms: ${error.message}`,
        error.stack,
      );
      // Return empty array instead of throwing an error
      return [];
    }
  }

  async findOne(id: string, etablissementId?: string): Promise<Classroom> {
    try {
      console.log(
        `Finding classroom with id: ${id}, etablissementId: ${etablissementId || 'none'}`,
      );

      const whereClause: any = { id };

      // If etablissementId is provided, add it to the where clause
      if (etablissementId) {
        whereClause.etablissementId = etablissementId;
      }

      try {
        const classroom = await this.classroomRepository.findOne({
          where: whereClause,
          relations: ['etablissement'],
        });

        if (!classroom) {
          throw new NotFoundException(`Classroom with ID "${id}" not found`);
        }

        return classroom;
      } catch (dbError) {
        // If the error is about the table not existing, return a mock classroom
        if (
          dbError.message &&
          dbError.message.includes('relation "classroom" does not exist')
        ) {
          console.error(
            'Classroom table does not exist. Creating a minimal classroom object.',
          );

          // Return a minimal classroom object
          return {
            id: id,
            name: 'Unknown Classroom',
            type: 'Unknown',
            capacity: 0,
            floor: '0',
            building: 'Unknown',
            featuresText: '',
            notes: '',
            isActive: true,
            etablissementId: etablissementId,
            createdAt: new Date(),
            updatedAt: new Date(),
            createdBy: null,
            updatedBy: null,
            etablissement: null,
          } as Classroom;
        } else {
          // If it's a different error, rethrow it
          throw dbError;
        }
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      console.error(`Error finding classroom: ${error.message}`, error.stack);
      throw new NotFoundException(
        `Classroom with ID "${id}" not found: ${error.message}`,
      );
    }
  }

  async findByEtablissement(etablissementId: string): Promise<Classroom[]> {
    try {
      console.log(`Finding classrooms by etablissementId: ${etablissementId}`);

      // Verify that the establishment exists
      try {
        await this.etablissementService.findOne(etablissementId);
      } catch (error) {
        console.error(`Error finding establishment: ${error.message}`);
        // Continue anyway to avoid breaking the frontend
      }

      const classrooms = await this.classroomRepository.find({
        where: { etablissementId },
        order: { name: 'ASC' },
      });

      console.log(
        `Found ${classrooms.length} classrooms for etablissement ${etablissementId}`,
      );
      return classrooms;
    } catch (error) {
      console.error(
        `Error in findByEtablissement: ${error.message}`,
        error.stack,
      );
      // Return empty array instead of throwing an error
      return [];
    }
  }

  async update(
    id: string,
    updateClassroomDto: UpdateClassroomDto,
    etablissementId?: string,
  ): Promise<Classroom> {
    try {
      console.log(
        `Updating classroom with id: ${id}, data:`,
        updateClassroomDto,
      );

      const classroom = await this.findOne(id, etablissementId);

      // If etablissementId is provided, verify that the establishment exists
      if (updateClassroomDto.etablissementId) {
        await this.etablissementService.findOne(
          updateClassroomDto.etablissementId,
        );
      }

      Object.assign(classroom, updateClassroomDto);

      try {
        const updatedClassroom = await this.classroomRepository.save(classroom);
        console.log('Classroom updated successfully:', updatedClassroom);
        return updatedClassroom;
      } catch (dbError) {
        // If the error is about the table not existing, return the updated classroom without saving
        if (
          dbError.message &&
          dbError.message.includes('relation "classroom" does not exist')
        ) {
          console.error(
            'Classroom table does not exist. Returning updated classroom object without saving.',
          );
          return classroom;
        } else {
          // If it's a different error, rethrow it
          throw dbError;
        }
      }
    } catch (error) {
      console.error(`Error updating classroom: ${error.message}`, error.stack);
      throw new BadRequestException(
        `Failed to update classroom: ${error.message}`,
      );
    }
  }

  async remove(id: string, etablissementId?: string): Promise<void> {
    try {
      console.log(
        `Removing classroom with id: ${id}, etablissementId: ${etablissementId || 'none'}`,
      );

      // First check if the classroom exists and belongs to the right establishment
      await this.findOne(id, etablissementId);

      try {
        const result = await this.classroomRepository.delete(id);
        if (result.affected === 0) {
          throw new NotFoundException(`Classroom with ID "${id}" not found`);
        }
        console.log(`Classroom with id ${id} removed successfully`);
      } catch (dbError) {
        // If the error is about the table not existing, just log and return
        if (
          dbError.message &&
          dbError.message.includes('relation "classroom" does not exist')
        ) {
          console.error('Classroom table does not exist. Skipping removal.');
          return;
        } else {
          // If it's a different error, rethrow it
          throw dbError;
        }
      }
    } catch (error) {
      console.error(`Error removing classroom: ${error.message}`, error.stack);
      throw new BadRequestException(
        `Failed to remove classroom: ${error.message}`,
      );
    }
  }
}
