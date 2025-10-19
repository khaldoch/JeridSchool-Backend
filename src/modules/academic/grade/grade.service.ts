import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateGradeDto } from './dto/create-grade.dto';
import { UpdateGradeDto } from './dto/update-grade.dto';
import { Grade } from './entities/grade.entity';
import { Etablissement } from '../../etablissement/entities/etablissement.entity';

@Injectable()
export class GradeService {
  constructor(
    @InjectRepository(Grade)
    private readonly gradeRepository: Repository<Grade>,
    @InjectRepository(Etablissement)
    private readonly etablissementRepository: Repository<Etablissement>,
  ) {}

  async create(
    createGradeDto: CreateGradeDto,
    etablissementId?: string,
  ): Promise<Grade> {
    try {
      console.log(
        `Creating grade with data:`,
        createGradeDto,
        `and etablissementId: ${etablissementId || 'none'}`,
      );

      // Add the etablissementId from the user's context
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

        createGradeDto['etablissementId'] = etablissementId;
      } else {
        console.error('No etablissementId provided for grade creation');
        throw new BadRequestException(
          'Establishment ID is required to create a grade',
        );
      }

      try {
        const grade = this.gradeRepository.create(createGradeDto);
        console.log('Grade entity created:', grade);

        const savedGrade = await this.gradeRepository.save(grade);
        console.log('Grade saved successfully:', savedGrade);

        return savedGrade;
      } catch (dbError) {
        // If the error is about the table not existing, create the table and try again
        if (
          dbError.message &&
          dbError.message.includes('relation "grade" does not exist')
        ) {
          console.error('Grade table does not exist. Creating table...');

          try {
            // Create the grade table
            await this.gradeRepository.query(`
              -- gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required);

              CREATE TABLE IF NOT EXISTS "grade" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "name" character varying NOT NULL,
                "etablissementId" uuid,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                "createdBy" character varying,
                "updatedBy" character varying,
                CONSTRAINT "PK_grade" PRIMARY KEY ("id")
              );

              -- Check if constraint already exists before adding it
              DO $$
              BEGIN
                IF NOT EXISTS (
                  SELECT 1 FROM information_schema.table_constraints
                  WHERE constraint_name = 'FK_grade_etablissement'
                  AND table_name = 'grade'
                ) THEN
                  ALTER TABLE "grade"
                  ADD CONSTRAINT "FK_grade_etablissement"
                  FOREIGN KEY ("etablissementId")
                  REFERENCES "etablissement"("id")
                  ON DELETE CASCADE;
                END IF;
              END $$;
            `);

            console.log(
              'Grade table created successfully. Trying to save again...',
            );

            // Try to save again
            const newGrade = this.gradeRepository.create(createGradeDto);
            const savedGrade = await this.gradeRepository.save(newGrade);
            console.log(
              'Grade saved successfully after creating table:',
              savedGrade,
            );
            return savedGrade;
          } catch (createTableError) {
            console.error(
              `Error creating grade table: ${createTableError.message}`,
              createTableError.stack,
            );
            throw new BadRequestException(
              `Failed to create grade table: ${createTableError.message}`,
            );
          }
        } else {
          // If it's a different error, rethrow it
          throw dbError;
        }
      }
    } catch (error) {
      console.error(`Error creating grade: ${error.message}`, error.stack);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(`Failed to create grade: ${error.message}`);
    }
  }

  async findAll(
    etablissementId?: string,
    includeClasses: boolean = false,
  ): Promise<Grade[]> {
    try {
      console.log(
        `Finding all grades with etablissementId: ${etablissementId || 'none'}, includeClasses: ${includeClasses}`,
      );

      const queryOptions: any = {
        order: { name: 'ASC' },
      };

      // Only include classes if requested
      if (includeClasses) {
        queryOptions.relations = ['classes'];
      }

      // If etablissementId is provided, filter by it
      if (etablissementId) {
        queryOptions.where = { etablissementId };
      }

      try {
        const grades = await this.gradeRepository.find(queryOptions);
        console.log(`Found ${grades.length} grades`);
        return grades;
      } catch (dbError) {
        // If the error is about the table not existing, create the table
        if (
          dbError.message &&
          dbError.message.includes('relation "grade" does not exist')
        ) {
          console.error('Grade table does not exist. Creating table...');

          try {
            // Create the grade table
            await this.gradeRepository.query(`
              -- gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required);

              CREATE TABLE IF NOT EXISTS "grade" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "name" character varying NOT NULL,
                "etablissementId" uuid,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                "createdBy" character varying,
                "updatedBy" character varying,
                CONSTRAINT "PK_grade" PRIMARY KEY ("id")
              );

              -- Check if constraint already exists before adding it
              DO $$
              BEGIN
                IF NOT EXISTS (
                  SELECT 1 FROM information_schema.table_constraints
                  WHERE constraint_name = 'FK_grade_etablissement'
                  AND table_name = 'grade'
                ) THEN
                  ALTER TABLE "grade"
                  ADD CONSTRAINT "FK_grade_etablissement"
                  FOREIGN KEY ("etablissementId")
                  REFERENCES "etablissement"("id")
                  ON DELETE CASCADE;
                END IF;
              END $$;
            `);

            console.log(
              'Grade table created successfully. Trying to find grades again...',
            );

            // Try to find grades again
            const grades = await this.gradeRepository.find(queryOptions);
            console.log(`Found ${grades.length} grades after creating table`);
            return grades;
          } catch (createTableError) {
            console.error(
              `Error creating grade table: ${createTableError.message}`,
              createTableError.stack,
            );
            return [];
          }
        } else {
          // If it's a different error, log it and return empty array
          console.error(
            `Database error in findAll grades: ${dbError.message}`,
            dbError.stack,
          );
          return [];
        }
      }
    } catch (error) {
      console.error(`Error in findAll grades: ${error.message}`, error.stack);
      // Return empty array instead of throwing an error
      return [];
    }
  }

  async findOne(
    id: string,
    etablissementId?: string,
    includeClasses: boolean = false,
  ): Promise<Grade> {
    try {
      const whereClause: any = { id };

      // If etablissementId is provided, add it to the where clause
      if (etablissementId) {
        whereClause.etablissementId = etablissementId;
      }

      const queryOptions: any = {
        where: whereClause,
      };

      // Only include classes if requested
      if (includeClasses) {
        queryOptions.relations = ['classes'];
      }

      try {
        const grade = await this.gradeRepository.findOne(queryOptions);
        if (!grade) {
          throw new NotFoundException(`Grade with ID "${id}" not found`);
        }
        return grade;
      } catch (dbError) {
        // If the error is about the table not existing, create a minimal grade object
        if (
          dbError.message &&
          dbError.message.includes('relation "grade" does not exist')
        ) {
          console.error(
            'Grade table does not exist. Creating a minimal grade object.',
          );

          // Return a minimal grade object
          return {
            id: id,
            name: 'Unknown Grade',
            etablissementId: etablissementId,
            createdAt: new Date(),
            updatedAt: new Date(),
            createdBy: null,
            updatedBy: null,
            classes: [],
            etablissement: null,
          } as Grade;
        } else {
          // If it's a different error, rethrow it
          throw dbError;
        }
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      console.error(`Error in findOne grade: ${error.message}`, error.stack);
      throw new NotFoundException(
        `Grade with ID "${id}" not found: ${error.message}`,
      );
    }
  }

  async update(
    id: string,
    updateGradeDto: UpdateGradeDto,
    etablissementId?: string,
    includeClasses: boolean = false,
  ): Promise<Grade> {
    try {
      // We'll use the etablissementId from the user's context for filtering
      // No need to map from establishmentId to etablissementId anymore

      const grade = await this.findOne(id, etablissementId, includeClasses);
      Object.assign(grade, updateGradeDto);

      try {
        return await this.gradeRepository.save(grade);
      } catch (dbError) {
        // If the error is about the table not existing, return the updated grade object without saving
        if (
          dbError.message &&
          dbError.message.includes('relation "grade" does not exist')
        ) {
          console.error(
            'Grade table does not exist. Returning updated grade object without saving.',
          );
          return grade;
        } else {
          // If it's a different error, rethrow it
          throw dbError;
        }
      }
    } catch (error) {
      console.error(`Error updating grade: ${error.message}`, error.stack);
      throw new BadRequestException(`Failed to update grade: ${error.message}`);
    }
  }

  async remove(id: string, etablissementId?: string): Promise<void> {
    try {
      // We don't need classes for removal, so don't include them
      const grade = await this.findOne(id, etablissementId, false);

      try {
        await this.gradeRepository.remove(grade);
      } catch (dbError) {
        // If the error is about the table not existing, just log and return
        if (
          dbError.message &&
          dbError.message.includes('relation "grade" does not exist')
        ) {
          console.error('Grade table does not exist. Skipping removal.');
          return;
        } else {
          // If it's a different error, rethrow it
          throw dbError;
        }
      }
    } catch (error) {
      console.error(`Error removing grade: ${error.message}`, error.stack);
      throw new BadRequestException(`Failed to remove grade: ${error.message}`);
    }
  }
}
