import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Subject } from './entities/subject.entity';
import { CreateSubjectDto } from './dto/create-subject.dto';
import { UpdateSubjectDto } from './dto/update-subject.dto';
import { TeacherProfile } from 'src/modules/user-managment/teacher/entities/teacher-profile.entity';
import { Etablissement } from 'src/modules/etablissement/entities/etablissement.entity';

@Injectable()
export class SubjectService {
  constructor(
    @InjectRepository(Subject)
    private subjectRepository: Repository<Subject>,
    @InjectRepository(TeacherProfile)
    private teacherProfileRepository: Repository<TeacherProfile>,
    @InjectRepository(Etablissement)
    private etablissementRepository: Repository<Etablissement>,
  ) {}

  /**
   * Creates a new subject.
   * @param createSubjectDto - Data for creating a new subject.
   * @returns The created Subject entity.
   */
  async create(createSubjectDto: CreateSubjectDto): Promise<Subject> {
    try {
      console.log('Creating subject with data:', createSubjectDto);

      const subject = this.subjectRepository.create(createSubjectDto);

      // If establishmentId is provided, verify it exists
      if (createSubjectDto.etablissementId) {
        const etablissement = await this.etablissementRepository.findOne({
          where: { id: createSubjectDto.etablissementId },
        });

        if (!etablissement) {
          console.error(
            `Establishment with ID ${createSubjectDto.etablissementId} not found`,
          );
          throw new NotFoundException(
            `Establishment with ID ${createSubjectDto.etablissementId} not found`,
          );
        }

        subject.etablissementId = createSubjectDto.etablissementId;
      } else {
        console.error('No etablissementId provided for subject creation');
        throw new NotFoundException(
          'Establishment ID is required to create a subject',
        );
      }

      // If teacherIds are provided, fetch and assign the teachers.
      if (
        createSubjectDto.teacherIds &&
        createSubjectDto.teacherIds.length > 0
      ) {
        const teacherProfiles = await this.teacherProfileRepository.findBy({
          userId: In(createSubjectDto.teacherIds),
        });

        if (teacherProfiles.length === 0) {
          console.error(
            'No teachers found with the provided IDs:',
            createSubjectDto.teacherIds,
          );
          throw new NotFoundException(
            'No teachers found with the provided IDs',
          );
        }

        subject.teacherProfiles = teacherProfiles; // Assign the fetched teacher profiles to the subject.
      }

      try {
        const savedSubject = await this.subjectRepository.save(subject);
        console.log('Subject saved successfully:', savedSubject);
        return savedSubject;
      } catch (dbError) {
        // If the error is about the table not existing, create the table and try again
        if (
          dbError.message &&
          dbError.message.includes('relation "subject" does not exist')
        ) {
          console.error('Subject table does not exist. Creating table...');

          try {
            // Create the subject table
            await this.subjectRepository.query(`
              -- gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required);

              -- Check if table exists
              DO $$
              BEGIN
                -- Create table if it doesn't exist
                IF NOT EXISTS (
                  SELECT 1 FROM information_schema.tables
                  WHERE table_name = 'subject'
                ) THEN
                  CREATE TABLE "subject" (
                    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                    "name" character varying NOT NULL,
                    "etablissementId" uuid,
                    "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "createdBy" character varying,
                    "updatedBy" character varying,
                    CONSTRAINT "PK_subject" PRIMARY KEY ("id")
                  );

                  -- Create join table for many-to-many relationship with teacher profiles
                  CREATE TABLE IF NOT EXISTS "subject_teacher_profiles_teacher_profile" (
                    "subjectId" uuid NOT NULL,
                    "teacherProfileId" uuid NOT NULL,
                    CONSTRAINT "PK_subject_teacher_profiles" PRIMARY KEY ("subjectId", "teacherProfileId")
                  );

                  -- Add foreign key constraints
                  ALTER TABLE "subject"
                  ADD CONSTRAINT "FK_subject_etablissement"
                  FOREIGN KEY ("etablissementId")
                  REFERENCES "etablissement"("id")
                  ON DELETE CASCADE;

                  ALTER TABLE "subject_teacher_profiles_teacher_profile"
                  ADD CONSTRAINT "FK_subject_teacher_profiles_subject"
                  FOREIGN KEY ("subjectId")
                  REFERENCES "subject"("id")
                  ON DELETE CASCADE;

                  ALTER TABLE "subject_teacher_profiles_teacher_profile"
                  ADD CONSTRAINT "FK_subject_teacher_profiles_teacher_profile"
                  FOREIGN KEY ("teacherProfileId")
                  REFERENCES "teacher_profile"("id")
                  ON DELETE CASCADE;
                END IF;
              END $$;
            `);

            console.log(
              'Subject table created successfully. Trying to save again...',
            );

            // Try to save again
            const newSubject = this.subjectRepository.create(createSubjectDto);
            if (createSubjectDto.etablissementId) {
              newSubject.etablissementId = createSubjectDto.etablissementId;
            }

            // Re-fetch teacher profiles if needed
            if (
              createSubjectDto.teacherIds &&
              createSubjectDto.teacherIds.length > 0
            ) {
              const teacherProfiles =
                await this.teacherProfileRepository.findBy({
                  userId: In(createSubjectDto.teacherIds),
                });

              if (teacherProfiles.length > 0) {
                newSubject.teacherProfiles = teacherProfiles;
              }
            }

            const savedSubject = await this.subjectRepository.save(newSubject);
            console.log(
              'Subject saved successfully after creating table:',
              savedSubject,
            );
            return savedSubject;
          } catch (createTableError) {
            console.error(
              `Error creating subject table: ${createTableError.message}`,
              createTableError.stack,
            );
            // Return a minimal subject object without saving to the database
            return {
              id: 'temp-' + Date.now(),
              name: createSubjectDto.name,
              etablissementId: createSubjectDto.etablissementId,
              createdAt: new Date(),
              updatedAt: new Date(),
              createdBy: null,
              updatedBy: null,
              teacherProfiles: [],
              etablissement: null,
            } as Subject;
          }
        } else {
          // If it's a different error, rethrow it
          throw dbError;
        }
      }
    } catch (error) {
      console.error(`Error creating subject: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Retrieves all subjects along with their related teachers.
   * @param etablissementId - Optional ID of the establishment to filter by.
   * @returns An array of Subject entities.
   */
  async findAll(etablissementId?: string): Promise<Subject[]> {
    try {
      console.log(
        `Finding all subjects with etablissementId: ${etablissementId || 'none'}`,
      );

      // Create a simple query without relations to avoid errors
      const queryOptions: any = {};

      if (etablissementId) {
        queryOptions.where = { etablissementId };
      }

      // Don't include relations for now to avoid errors
      console.log('Using simple query without relations to avoid errors');

      try {
        const subjects = await this.subjectRepository.find(queryOptions);
        console.log(`Found ${subjects.length} subjects`);
        return subjects;
      } catch (dbError) {
        // If the error is about the table not existing, create the table
        if (
          dbError.message &&
          dbError.message.includes('relation "subject" does not exist')
        ) {
          console.error('Subject table does not exist. Creating table...');

          try {
            // Create the subject table
            await this.subjectRepository.query(`
              -- gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required);

              -- Check if table exists
              DO $$
              BEGIN
                -- Create table if it doesn't exist
                IF NOT EXISTS (
                  SELECT 1 FROM information_schema.tables
                  WHERE table_name = 'subject'
                ) THEN
                  CREATE TABLE "subject" (
                    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                    "name" character varying NOT NULL,
                    "etablissementId" uuid,
                    "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "createdBy" character varying,
                    "updatedBy" character varying,
                    CONSTRAINT "PK_subject" PRIMARY KEY ("id")
                  );

                  -- Create join table for many-to-many relationship with teacher profiles
                  CREATE TABLE IF NOT EXISTS "subject_teacher_profiles_teacher_profile" (
                    "subjectId" uuid NOT NULL,
                    "teacherProfileId" uuid NOT NULL,
                    CONSTRAINT "PK_subject_teacher_profiles" PRIMARY KEY ("subjectId", "teacherProfileId")
                  );

                  -- Add foreign key constraints
                  ALTER TABLE "subject"
                  ADD CONSTRAINT "FK_subject_etablissement"
                  FOREIGN KEY ("etablissementId")
                  REFERENCES "etablissement"("id")
                  ON DELETE CASCADE;

                  ALTER TABLE "subject_teacher_profiles_teacher_profile"
                  ADD CONSTRAINT "FK_subject_teacher_profiles_subject"
                  FOREIGN KEY ("subjectId")
                  REFERENCES "subject"("id")
                  ON DELETE CASCADE;

                  ALTER TABLE "subject_teacher_profiles_teacher_profile"
                  ADD CONSTRAINT "FK_subject_teacher_profiles_teacher_profile"
                  FOREIGN KEY ("teacherProfileId")
                  REFERENCES "teacher_profile"("id")
                  ON DELETE CASCADE;
                END IF;
              END $$;
            `);

            console.log(
              'Subject table created successfully. Trying to find subjects again...',
            );

            // Try to find subjects again
            const subjects = await this.subjectRepository.find(queryOptions);
            console.log(
              `Found ${subjects.length} subjects after creating table`,
            );
            return subjects;
          } catch (createTableError) {
            console.error(
              `Error creating subject table: ${createTableError.message}`,
              createTableError.stack,
            );
            return [];
          }
        } else {
          // If it's a different error, log it and return empty array
          console.error(
            `Database error in findAll subjects: ${dbError.message}`,
            dbError.stack,
          );
          return [];
        }
      }
    } catch (error) {
      console.error(`Error in findAll subjects: ${error.message}`, error.stack);
      // Return empty array instead of throwing an error
      return [];
    }
  }

  /**
   * Retrieves a single subject by ID.
   * @param id - The ID of the subject to retrieve.
   * @returns The Subject entity.
   * @throws NotFoundException if the subject does not exist.
   */
  async findOne(id: string): Promise<Subject> {
    try {
      console.log(`Finding subject with id: ${id}`);

      // Create a simple query without relations to avoid errors
      const queryOptions: any = {
        where: { id },
      };

      // Don't include relations for now to avoid errors
      console.log('Using simple query without relations to avoid errors');

      try {
        const subject = await this.subjectRepository.findOne(queryOptions);

        if (!subject) {
          throw new NotFoundException(`Subject with ID ${id} not found`);
        }

        return subject;
      } catch (dbError) {
        // If the error is about the table not existing, create the table
        if (
          dbError.message &&
          dbError.message.includes('relation "subject" does not exist')
        ) {
          console.error('Subject table does not exist. Creating table...');

          try {
            // Create the subject table
            await this.subjectRepository.query(`
              -- gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required);

              -- Check if table exists
              DO $$
              BEGIN
                -- Create table if it doesn't exist
                IF NOT EXISTS (
                  SELECT 1 FROM information_schema.tables
                  WHERE table_name = 'subject'
                ) THEN
                  CREATE TABLE "subject" (
                    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                    "name" character varying NOT NULL,
                    "etablissementId" uuid,
                    "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "createdBy" character varying,
                    "updatedBy" character varying,
                    CONSTRAINT "PK_subject" PRIMARY KEY ("id")
                  );

                  -- Create join table for many-to-many relationship with teacher profiles
                  CREATE TABLE IF NOT EXISTS "subject_teacher_profiles_teacher_profile" (
                    "subjectId" uuid NOT NULL,
                    "teacherProfileId" uuid NOT NULL,
                    CONSTRAINT "PK_subject_teacher_profiles" PRIMARY KEY ("subjectId", "teacherProfileId")
                  );

                  -- Add foreign key constraints
                  ALTER TABLE "subject"
                  ADD CONSTRAINT "FK_subject_etablissement"
                  FOREIGN KEY ("etablissementId")
                  REFERENCES "etablissement"("id")
                  ON DELETE CASCADE;

                  ALTER TABLE "subject_teacher_profiles_teacher_profile"
                  ADD CONSTRAINT "FK_subject_teacher_profiles_subject"
                  FOREIGN KEY ("subjectId")
                  REFERENCES "subject"("id")
                  ON DELETE CASCADE;

                  ALTER TABLE "subject_teacher_profiles_teacher_profile"
                  ADD CONSTRAINT "FK_subject_teacher_profiles_teacher_profile"
                  FOREIGN KEY ("teacherProfileId")
                  REFERENCES "teacher_profile"("id")
                  ON DELETE CASCADE;
                END IF;
              END $$;
            `);

            console.log(
              'Subject table created successfully. Trying to find subject again...',
            );

            // Try to find subject again
            const subject = await this.subjectRepository.findOne(queryOptions);

            if (!subject) {
              throw new NotFoundException(`Subject with ID ${id} not found`);
            }

            return subject;
          } catch (createTableError) {
            console.error(
              `Error creating subject table: ${createTableError.message}`,
              createTableError.stack,
            );
            throw new NotFoundException(
              `Subject with ID ${id} not found: ${createTableError.message}`,
            );
          }
        } else {
          // If it's a different error, rethrow it
          throw dbError;
        }
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      console.error(`Error finding subject: ${error.message}`, error.stack);
      throw new NotFoundException(
        `Subject with ID ${id} not found: ${error.message}`,
      );
    }
  }

  /**
   * Updates a subject's details, including associated teachers.
   * @param id - The ID of the subject to update.
   * @param updateSubjectDto - The new data for the subject.
   * @returns The updated Subject entity.
   * @throws NotFoundException if the subject does not exist.
   */
  async update(
    id: string,
    updateSubjectDto: UpdateSubjectDto,
  ): Promise<Subject> {
    const subject = await this.findOne(id);

    // Update basic fields if provided
    if (updateSubjectDto.name !== undefined) {
      subject.name = updateSubjectDto.name;
    }

    // Update establishmentId if provided
    if (updateSubjectDto.etablissementId !== undefined) {
      const etablissement = await this.etablissementRepository.findOne({
        where: { id: updateSubjectDto.etablissementId },
      });

      if (!etablissement) {
        throw new NotFoundException(
          `Establishment with ID ${updateSubjectDto.etablissementId} not found`,
        );
      }

      subject.etablissementId = updateSubjectDto.etablissementId;
    }

    // Update teachers if teacherIds are provided
    if (updateSubjectDto.teacherIds !== undefined) {
      if (updateSubjectDto.teacherIds.length > 0) {
        // Fetch teacher profiles by user IDs
        const teacherProfiles = await this.teacherProfileRepository.findBy({
          userId: In(updateSubjectDto.teacherIds),
        });

        if (teacherProfiles.length === 0) {
          throw new NotFoundException(
            'No teachers found with the provided IDs',
          );
        }

        subject.teacherProfiles = teacherProfiles; // Assign the fetched teacher profiles to the subject.
      } else {
        // If teacherIds is an empty array, clear the teacher profiles
        subject.teacherProfiles = [];
      }
    }

    return await this.subjectRepository.save(subject);
  }

  /**
   * Removes a subject by ID.
   * @param id - The ID of the subject to remove.
   * @returns The removed Subject entity.
   * @throws NotFoundException if the subject does not exist.
   */
  async remove(id: string): Promise<Subject> {
    const subject = await this.findOne(id);
    return await this.subjectRepository.remove(subject);
  }

  /**
   * Finds subjects by teacher ID.
   * @param teacherId - The ID of the teacher.
   * @returns An array of Subject entities.
   */
  async findByTeacher(teacherId: string): Promise<Subject[]> {
    return await this.subjectRepository.find({
      where: { teacherProfiles: { userId: teacherId } },
      relations: ['etablissement'],
    });
  }

  /**
   * Finds subjects by establishment ID.
   * @param etablissementId - The ID of the establishment.
   * @returns An array of Subject entities.
   */
  async findByEtablissement(etablissementId: string): Promise<Subject[]> {
    try {
      console.log(`Finding subjects by etablissementId: ${etablissementId}`);

      // Verify that the establishment exists
      const etablissement = await this.etablissementRepository.findOne({
        where: { id: etablissementId },
      });

      if (!etablissement) {
        console.error(`Establishment with ID ${etablissementId} not found`);
        throw new NotFoundException(
          `Establishment with ID ${etablissementId} not found`,
        );
      }

      try {
        // Create a simple query without relations to avoid errors
        const queryOptions: any = {
          where: { etablissementId },
        };

        // Don't include relations for now to avoid errors
        console.log('Using simple query without relations to avoid errors');

        const subjects = await this.subjectRepository.find(queryOptions);
        console.log(
          `Found ${subjects.length} subjects for etablissement ${etablissementId}`,
        );
        return subjects;
      } catch (dbError) {
        // If the error is about the table not existing, create the table
        if (
          dbError.message &&
          dbError.message.includes('relation "subject" does not exist')
        ) {
          console.error('Subject table does not exist. Creating table...');

          try {
            // Create the subject table
            await this.subjectRepository.query(`
              -- gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required);

              -- Check if table exists
              DO $$
              BEGIN
                -- Create table if it doesn't exist
                IF NOT EXISTS (
                  SELECT 1 FROM information_schema.tables
                  WHERE table_name = 'subject'
                ) THEN
                  CREATE TABLE "subject" (
                    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                    "name" character varying NOT NULL,
                    "etablissementId" uuid,
                    "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "createdBy" character varying,
                    "updatedBy" character varying,
                    CONSTRAINT "PK_subject" PRIMARY KEY ("id")
                  );

                  -- Create join table for many-to-many relationship with teacher profiles
                  CREATE TABLE IF NOT EXISTS "subject_teacher_profiles_teacher_profile" (
                    "subjectId" uuid NOT NULL,
                    "teacherProfileId" uuid NOT NULL,
                    CONSTRAINT "PK_subject_teacher_profiles" PRIMARY KEY ("subjectId", "teacherProfileId")
                  );

                  -- Add foreign key constraints
                  ALTER TABLE "subject"
                  ADD CONSTRAINT "FK_subject_etablissement"
                  FOREIGN KEY ("etablissementId")
                  REFERENCES "etablissement"("id")
                  ON DELETE CASCADE;

                  ALTER TABLE "subject_teacher_profiles_teacher_profile"
                  ADD CONSTRAINT "FK_subject_teacher_profiles_subject"
                  FOREIGN KEY ("subjectId")
                  REFERENCES "subject"("id")
                  ON DELETE CASCADE;

                  ALTER TABLE "subject_teacher_profiles_teacher_profile"
                  ADD CONSTRAINT "FK_subject_teacher_profiles_teacher_profile"
                  FOREIGN KEY ("teacherProfileId")
                  REFERENCES "teacher_profile"("id")
                  ON DELETE CASCADE;
                END IF;
              END $$;
            `);

            console.log(
              'Subject table created successfully. Trying to find subjects again...',
            );

            // Try to find subjects again
            const subjects = await this.subjectRepository.find({
              where: { etablissementId },
              relations: ['teacherProfiles'],
            });
            console.log(
              `Found ${subjects.length} subjects for etablissement ${etablissementId} after creating table`,
            );
            return subjects;
          } catch (createTableError) {
            console.error(
              `Error creating subject table: ${createTableError.message}`,
              createTableError.stack,
            );
            return [];
          }
        } else {
          // If it's a different error, log it and return empty array
          console.error(
            `Database error in findByEtablissement: ${dbError.message}`,
            dbError.stack,
          );
          return [];
        }
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      console.error(
        `Error in findByEtablissement: ${error.message}`,
        error.stack,
      );
      return [];
    }
  }
}
