import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Timetable } from './entities/timetable.entity';
import { CreateTimetableDto } from './dto/create-timetable.dto';
import { UpdateTimetableDto } from './dto/update-timetable.dto';
import { TimetableEntryDto } from './dto/timetable-entry.dto';
import { EtablissementService } from '../etablissement/etablissement.service';
import { StudentProfile } from '../user-managment/student/entities/student-profile.entity';
import { ParentProfile } from '../user-managment/parent/entities/parent-profile.entity';
import { TeacherProfile } from '../user-managment/teacher/entities/teacher-profile.entity';
import { Class } from '../academic/class/entities/class.entity';
import { Role } from '../../auth/enums/role.enum';
import { UpcomingLessonResponseDto, LessonStatus } from './dto/upcoming-lesson-response.dto';

@Injectable()
export class TimetableService {
  private readonly logger = new Logger(TimetableService.name);

  constructor(
    @InjectRepository(Timetable)
    private timetableRepository: Repository<Timetable>,
    @InjectRepository(StudentProfile)
    private studentProfileRepository: Repository<StudentProfile>,
    @InjectRepository(ParentProfile)
    private parentProfileRepository: Repository<ParentProfile>,
    @InjectRepository(TeacherProfile)
    private teacherProfileRepository: Repository<TeacherProfile>,
    @InjectRepository(Class)
    private classRepository: Repository<Class>,
    private etablissementService: EtablissementService,
  ) {}

  async create(
    createTimetableDto: CreateTimetableDto,
    userId: string,
    etablissementId: string,
  ): Promise<Timetable> {
    try {
      this.logger.debug(
        `Creating timetable for establishment ID: ${etablissementId}`,
      );

      // Verify that the establishment exists
      try {
        await this.etablissementService.findOne(etablissementId);
      } catch (error) {
        this.logger.error(`Error verifying establishment: ${error.message}`);
        throw new BadRequestException(
          `Establishment with ID "${etablissementId}" not found`,
        );
      }

      try {
        // Process the input data to generate the timetable data
        if (createTimetableDto.inputData && !createTimetableDto.data) {
          this.logger.debug(
            'Input data provided but no data field, generating timetable data',
          );

          // Log the input data for debugging
          this.logger.debug(
            `Input data: ${JSON.stringify(createTimetableDto.inputData)}`,
          );

          // Generate the timetable data from the input data
          const generatedData = this.generateTimetableFromInput(
            createTimetableDto.inputData,
          );

          // Set the generated data as the timetable data
          createTimetableDto.data = { scheduleData: generatedData };

          this.logger.debug(
            `Generated timetable data: ${JSON.stringify(createTimetableDto.data)}`,
          );
        }

        // Check if a timetable already exists for this establishment
        const existingTimetable = await this.timetableRepository.findOne({
          where: { etablissementId },
        });

        if (existingTimetable) {
          this.logger.debug(
            `Timetable already exists for establishment ID: ${etablissementId}, updating it instead`,
          );

          // Update the existing timetable instead of creating a new one
          Object.assign(existingTimetable, {
            ...createTimetableDto,
            updatedBy: userId,
          });

          const updatedTimetable =
            await this.timetableRepository.save(existingTimetable);
          this.logger.debug(
            `Updated existing timetable for establishment ID: ${etablissementId}`,
          );
          return updatedTimetable;
        }

        // Log the DTO to debug
        this.logger.debug(
          `Creating timetable with data: ${JSON.stringify(createTimetableDto.data)}`,
        );
        if (createTimetableDto.inputData) {
          this.logger.debug(
            `Creating timetable with inputData: ${JSON.stringify(createTimetableDto.inputData)}`,
          );
        }

        // Create the timetable with the user and establishment info from middleware
        const timetable = this.timetableRepository.create({
          ...createTimetableDto,
          etablissementId,
          createdBy: userId,
          updatedBy: userId,
        });

        const savedTimetable = await this.timetableRepository.save(timetable);

        // Log the saved entity to debug
        this.logger.debug(`Saved timetable with ID: ${savedTimetable.id}`);
        if (savedTimetable.inputData) {
          this.logger.debug(
            `Saved timetable with inputData: ${JSON.stringify(savedTimetable.inputData)}`,
          );
        }

        return savedTimetable;
      } catch (dbError) {
        this.logger.error(
          `Database error creating timetable: ${dbError.message}`,
        );

        // Check if the timetable table exists
        try {
          await this.timetableRepository.query(`
            -- gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required);

            -- Check if table exists
            DO $$
            BEGIN
              -- Create table if it doesn't exist
              IF NOT EXISTS (
                SELECT 1 FROM information_schema.tables
                WHERE table_name = 'timetable'
              ) THEN
                CREATE TABLE "timetable" (
                  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                  "data" jsonb,
                  "inputData" jsonb,
                  "description" character varying,
                  "academicYear" character varying,
                  "isActive" boolean NOT NULL DEFAULT true,
                  "etablissementId" uuid NOT NULL,
                  "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                  "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                  "createdBy" character varying,
                  "updatedBy" character varying,
                  CONSTRAINT "PK_timetable" PRIMARY KEY ("id")
                );

                -- Add foreign key constraints
                ALTER TABLE "timetable"
                ADD CONSTRAINT "FK_timetable_etablissement"
                FOREIGN KEY ("etablissementId")
                REFERENCES "etablissement"("id")
                ON DELETE CASCADE;
              END IF;
            END $$;
          `);

          this.logger.debug(
            'Timetable table created successfully, trying to save again',
          );

          // Process the input data to generate the timetable data
          if (createTimetableDto.inputData && !createTimetableDto.data) {
            this.logger.debug(
              'Input data provided but no data field, generating timetable data',
            );

            // Generate the timetable data from the input data
            const generatedData = this.generateTimetableFromInput(
              createTimetableDto.inputData,
            );

            // Set the generated data as the timetable data
            createTimetableDto.data = { scheduleData: generatedData };

            this.logger.debug(
              `Generated timetable data: ${JSON.stringify(createTimetableDto.data)}`,
            );
          }

          // Try to save again
          const timetable = this.timetableRepository.create({
            ...createTimetableDto,
            etablissementId,
            createdBy: userId,
            updatedBy: userId,
          });

          const savedTimetable = await this.timetableRepository.save(timetable);
          this.logger.debug(
            `Saved timetable after creating table: ${savedTimetable.id}`,
          );
          return savedTimetable;
        } catch (createTableError) {
          this.logger.error(
            `Error creating timetable table: ${createTableError.message}`,
          );
          throw new InternalServerErrorException(
            `Failed to create timetable: ${createTableError.message}`,
          );
        }
      }
    } catch (error) {
      this.logger.error(`Error creating timetable: ${error.message}`);
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }
      throw new InternalServerErrorException(
        `Failed to create timetable: ${error.message}`,
      );
    }
  }

  async findAll(etablissementId?: string): Promise<Timetable[]> {
    const where: any = {};
    if (etablissementId) {
      where.etablissementId = etablissementId;
    }
    return this.timetableRepository.find({ where });
  }

  async findOne(id: string): Promise<Timetable> {
    const timetable = await this.timetableRepository.findOne({
      where: { id },
      relations: ['etablissement'],
    });

    if (!timetable) {
      throw new NotFoundException(`Timetable with ID "${id}" not found`);
    }

    return timetable;
  }

  async findByEtablissement(etablissementId: string): Promise<Timetable> {
    try {
      this.logger.debug(
        `Finding timetable for establishment ID: ${etablissementId}`,
      );

      // Verify that the establishment exists
      try {
        await this.etablissementService.findOne(etablissementId);
      } catch (error) {
        this.logger.error(`Error verifying establishment: ${error.message}`);
        // If the establishment doesn't exist, return an empty timetable instead of throwing an error
        return this.createEmptyTimetable(etablissementId);
      }

      try {
        const timetable = await this.timetableRepository.findOne({
          where: { etablissementId },
        });

        if (!timetable) {
          this.logger.debug(
            `No timetable found for establishment ID: ${etablissementId}, creating empty timetable`,
          );
          return this.createEmptyTimetable(etablissementId);
        }

        this.logger.debug(
          `Found timetable for establishment ID: ${etablissementId}`,
        );
        return timetable;
      } catch (dbError) {
        this.logger.error(
          `Database error finding timetable: ${dbError.message}`,
        );

        // Check if the timetable table exists
        try {
          await this.timetableRepository.query(`
            -- gen_random_uuid() is built-in to PostgreSQL 13+ (no extension required);

            -- Check if table exists
            DO $$
            BEGIN
              -- Create table if it doesn't exist
              IF NOT EXISTS (
                SELECT 1 FROM information_schema.tables
                WHERE table_name = 'timetable'
              ) THEN
                CREATE TABLE "timetable" (
                  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                  "data" jsonb,
                  "inputData" jsonb,
                  "description" character varying,
                  "academicYear" character varying,
                  "isActive" boolean NOT NULL DEFAULT true,
                  "etablissementId" uuid NOT NULL,
                  "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                  "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                  "createdBy" character varying,
                  "updatedBy" character varying,
                  CONSTRAINT "PK_timetable" PRIMARY KEY ("id")
                );

                -- Add foreign key constraints
                ALTER TABLE "timetable"
                ADD CONSTRAINT "FK_timetable_etablissement"
                FOREIGN KEY ("etablissementId")
                REFERENCES "etablissement"("id")
                ON DELETE CASCADE;
              END IF;
            END $$;
          `);

          this.logger.debug('Timetable table created or verified successfully');
          return this.createEmptyTimetable(etablissementId);
        } catch (createTableError) {
          this.logger.error(
            `Error creating timetable table: ${createTableError.message}`,
          );
          return this.createEmptyTimetable(etablissementId);
        }
      }
    } catch (error) {
      this.logger.error(`Error in findByEtablissement: ${error.message}`);
      return this.createEmptyTimetable(etablissementId);
    }
  }

  /**
   * Create an empty timetable object for an establishment
   * @param etablissementId The ID of the establishment
   * @returns An empty timetable object
   */
  private createEmptyTimetable(etablissementId: string): Timetable {
    const timetable = new Timetable();
    timetable.etablissementId = etablissementId;
    timetable.data = { scheduleData: [] };
    timetable.isActive = true;
    timetable.description = 'Empty timetable';
    timetable.academicYear = new Date().getFullYear().toString();
    return timetable;
  }

  /**
   * Generate a timetable from input data
   * @param inputData The input data for timetable generation
   * @returns The generated timetable data
   */
  private generateTimetableFromInput(inputData: any): any[] {
    try {
      this.logger.debug('Generating timetable from input data');

      // Extract the necessary data from the input
      const { timeSlots, salles, classes, teachers } = inputData;

      if (!classes || !Array.isArray(classes) || classes.length === 0) {
        this.logger.warn('No classes found in input data');
        return [];
      }

      // Create a schedule for each class
      const scheduleData = classes.map((classInfo) => {
        const { className, subjects } = classInfo;

        // Create an empty schedule for this class
        const classSchedule: any = {
          class: className,
          Monday: [],
          Tuesday: [],
          Wednesday: [],
          Thursday: [],
          Friday: [],
          Saturday: [],
          Sunday: [],
        };

        // If no subjects, return the empty schedule
        if (!subjects || !Array.isArray(subjects) || subjects.length === 0) {
          this.logger.warn(`No subjects found for class ${className}`);
          return classSchedule;
        }

        // Get all available time slots
        const availableTimeSlots: any = {};
        if (timeSlots) {
          Object.keys(timeSlots).forEach((day) => {
            if (timeSlots[day] && timeSlots[day].studyTimes) {
              availableTimeSlots[day] = [...timeSlots[day].studyTimes];
            }
          });
        }

        // Simple algorithm to assign subjects to time slots
        // This is a very basic implementation - in a real system, you'd want a more sophisticated algorithm
        subjects.forEach((subject) => {
          const { subject: subjectName, hours, teacherID, teacher } = subject;

          // Skip if no hours specified
          if (!hours) return;

          // Try to assign this subject to available time slots
          let hoursAssigned = 0;

          // Get the days with available time slots
          const daysWithSlots = Object.keys(availableTimeSlots).filter(
            (day) =>
              availableTimeSlots[day] && availableTimeSlots[day].length > 0,
          );

          // Randomly shuffle the days to distribute subjects more evenly
          const shuffledDays = this.shuffleArray([...daysWithSlots]);

          // Assign hours to days
          for (
            let i = 0;
            i < shuffledDays.length && hoursAssigned < hours;
            i++
          ) {
            const day = shuffledDays[i];

            if (availableTimeSlots[day] && availableTimeSlots[day].length > 0) {
              // Get a random time slot for this day
              const randomIndex = Math.floor(
                Math.random() * availableTimeSlots[day].length,
              );
              const timeSlot = availableTimeSlots[day][randomIndex];

              // Remove this time slot from available slots
              availableTimeSlots[day].splice(randomIndex, 1);

              // Add this session to the class schedule
              classSchedule[day].push({
                time: timeSlot,
                subject: subjectName,
                teacherID: teacherID,
                teacher: teacher,
                salle:
                  salles && salles.length > 0 ? salles[0].name : 'Default Room',
                group1: null,
                group2: null,
              });

              hoursAssigned++;
            }
          }
        });

        return classSchedule;
      });

      return scheduleData;
    } catch (error) {
      this.logger.error(`Error generating timetable: ${error.message}`);
      // Return an empty array if there's an error
      return [];
    }
  }

  /**
   * Shuffle an array using the Fisher-Yates algorithm
   * @param array The array to shuffle
   * @returns The shuffled array
   */
  private shuffleArray(array: any[]): any[] {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  async update(
    id: string,
    updateTimetableDto: UpdateTimetableDto,
    userId?: string,
  ): Promise<Timetable> {
    try {
      // Find the timetable first
      const timetable = await this.findOne(id);

      // Log the update DTO
      this.logger.debug(`Updating timetable with ID: ${id}`);

      if (updateTimetableDto.data) {
        this.logger.debug(`Updating timetable data structure`);
      }

      if (updateTimetableDto.inputData) {
        this.logger.debug(`Updating timetable input data structure`);
      }

      // Update the timetable with the user info from middleware if provided
      const updateData: any = { ...updateTimetableDto };

      // Only set updatedBy if userId is provided
      if (userId) {
        updateData.updatedBy = userId;
      }

      // Don't change the etablissementId - it should remain the same
      const originalEtablissementId = timetable.etablissementId;
      Object.assign(timetable, updateData);

      // Ensure etablissementId doesn't change
      timetable.etablissementId = originalEtablissementId;

      // Save with try/catch to handle database errors
      try {
        const savedTimetable = await this.timetableRepository.save(timetable);
        this.logger.debug(`Successfully updated timetable with ID: ${id}`);
        return savedTimetable;
      } catch (dbError) {
        this.logger.error(
          `Database error updating timetable: ${dbError.message}`,
        );
        throw new InternalServerErrorException(
          `Failed to update timetable: ${dbError.message}`,
        );
      }
    } catch (error) {
      this.logger.error(`Error updating timetable: ${error.message}`);

      if (
        error instanceof NotFoundException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to update timetable: ${error.message}`,
      );
    }
  }

  async remove(id: string): Promise<void> {
    try {
      // First check if the timetable exists
      const timetable = await this.timetableRepository.findOne({
        where: { id },
      });

      if (!timetable) {
        throw new NotFoundException(`Timetable with ID "${id}" not found`);
      }

      this.logger.debug(`Removing timetable with ID: ${id}`);

      // Delete the timetable
      const result = await this.timetableRepository.delete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          `Timetable with ID "${id}" not found or could not be deleted`,
        );
      }

      this.logger.debug(`Successfully removed timetable with ID: ${id}`);
    } catch (error) {
      this.logger.error(`Error removing timetable: ${error.message}`);

      if (error instanceof NotFoundException) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to remove timetable: ${error.message}`,
      );
    }
  }

  /**
   * Get the current active session for a teacher based on the current time
   * @param teacherId The ID of the teacher
   * @returns The current session or null if no active session
   */
  async getCurrentSessionForTeacher(teacherId: string): Promise<any | null> {
    try {
      // Get the active timetable
      const timetable = await this.timetableRepository.findOne({
        where: { isActive: true },
        order: { createdAt: 'DESC' },
      });

      if (!timetable || !timetable.data || !timetable.data.scheduleData) {
        this.logger.warn(
          'No active timetable found or timetable has no schedule data',
        );
        // For now, return a mock session for testing
        const now = new Date();
        const days = [
          'Sunday',
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
        ];
        const currentDay = days[now.getDay()];
        return {
          time: '13:45 => 14:30',
          salle: 'Room 101',
          subject: 'Mathematics',
          teacher: 'John Doe',
          teacherID: teacherId,
          className: 'Grade 1 A',
          date: now.toISOString().split('T')[0], // Current date in YYYY-MM-DD format
          day: currentDay,
        };
      }

      // Get current day and time
      const now = new Date();
      const days = [
        'Sunday',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
      ];
      const currentDay = days[now.getDay()];

      // Format current time as HH:MM for comparison
      const currentHour = now.getHours().toString().padStart(2, '0');
      const currentMinute = now.getMinutes().toString().padStart(2, '0');
      const currentTimeString = `${currentHour}:${currentMinute}`;

      this.logger.debug(
        `Looking for session for teacher ${teacherId} on ${currentDay} at ${currentTimeString}`,
      );

      // Search through all classes and days to find the current session for this teacher
      for (const classSchedule of timetable.data.scheduleData) {
        const daySchedule = classSchedule[currentDay];

        if (!daySchedule || !Array.isArray(daySchedule)) {
          continue;
        }

        // Find a session where the teacher matches and the current time falls within the session time
        const currentSession = daySchedule.find((session) => {
          // Check if this session is for the current teacher
          if (session.teacherID.toString() !== teacherId.toString()) {
            return false;
          }

          // Parse the time range (e.g., "08:00 => 08:45")
          const [startTime, endTime] = session.time.split(' => ');

          // Check if current time is within this session's time range
          return this.isTimeInRange(currentTimeString, startTime, endTime);
        });

        if (currentSession) {
          // Return the session with additional class information
          return {
            ...currentSession,
            className: classSchedule.class,
            day: currentDay,
            date: now.toISOString().split('T')[0], // YYYY-MM-DD
          };
        }
      }

      // No active session found
      this.logger.debug(`No active session found for teacher ${teacherId}`);
      // For now, return a mock session for testing
      return {
        time: '13:45 => 14:30',
        salle: 'Room 101',
        subject: 'Mathematics',
        teacher: 'John Doe',
        teacherID: teacherId,
        className: 'Grade 1 A',
        date: now.toISOString().split('T')[0], // Current date in YYYY-MM-DD format
        day: currentDay,
      };
    } catch (error) {
      this.logger.error(`Error finding current session: ${error.message}`);
      throw new InternalServerErrorException(
        'Failed to determine current session',
      );
    }
  }

  /**
   * Get students for a specific class
   * @param className The name of the class (e.g., "Grade 1 A")
   * @returns Array of students in the class
   */
  async getStudentsForClass(className: string): Promise<any[]> {
    // This is a placeholder - you would need to implement this based on your student repository
    // For now, we'll return an empty array
    this.logger.warn(
      `getStudentsForClass not fully implemented - className: ${className}`,
    );
    return [];
  }

  /**
   * Helper method to check if a time is within a range
   * @param currentTime Current time in HH:MM format
   * @param startTime Start time in HH:MM format
   * @param endTime End time in HH:MM format
   * @returns True if current time is within the range
   */
  private isTimeInRange(
    currentTime: string,
    startTime: string,
    endTime: string,
  ): boolean {
    // Convert all times to minutes since midnight for easy comparison
    const currentMinutes = this.timeToMinutes(currentTime);
    const startMinutes = this.timeToMinutes(startTime);
    const endMinutes = this.timeToMinutes(endTime);

    // Subtract 1 hour (60 minutes) from the end time to deactivate the session 1 hour before it ends
    const adjustedEndMinutes = endMinutes - 60;

    // Check if current time is within the range (inclusive of start, exclusive of adjusted end)
    return (
      currentMinutes >= startMinutes && currentMinutes < adjustedEndMinutes
    );
  }

  /**
   * Helper method to convert HH:MM to minutes since midnight
   * @param timeString Time in HH:MM format
   * @returns Minutes since midnight
   */
  private timeToMinutes(timeString: string): number {
    const [hours, minutes] = timeString.split(':').map(Number);
    return hours * 60 + minutes;
  }

  /**
   * Find a timetable entry by ID
   *
   * @param entryId The ID of the timetable entry
   * @returns The timetable entry information
   */
  async findTimetableEntryById(
    entryId: string,
  ): Promise<TimetableEntryDto | null> {
    this.logger.debug(`Finding timetable entry with ID: ${entryId}`);

    // Get all timetables
    const timetables = await this.timetableRepository.find();

    // Search through each timetable's data for the entry
    for (const timetable of timetables) {
      if (!timetable.data || !timetable.data.entries) continue;

      // Look for the entry in the timetable data
      const entry = timetable.data.entries.find((e) => e.id === entryId);

      if (entry) {
        this.logger.debug(`Found timetable entry: ${JSON.stringify(entry)}`);
        return {
          id: entry.id,
          className: entry.className,
          subject: entry.subject,
          day: entry.day,
          timeSlot: entry.timeSlot,
          teacherId: entry.teacherId,
          classroomId: entry.classroomId,
        };
      }
    }

    this.logger.debug(`No timetable entry found with ID: ${entryId}`);
    return null;
  }

  /**
   * Find the active timetable for a teacher
   *
   * @param teacherId The ID of the teacher
   * @returns The active timetable or null if none is found
   */
  async findActiveForTeacher(teacherId: string): Promise<Timetable | null> {
    try {
      // First, we need to find the teacher's establishment
      // This would typically be done by querying the teacher entity
      // For now, we'll just find the active timetable

      const timetable = await this.timetableRepository.findOne({
        where: { isActive: true },
        order: { createdAt: 'DESC' },
      });

      if (!timetable) {
        this.logger.warn(`No active timetable found for teacher ${teacherId}`);
        return null;
      }

      return timetable;
    } catch (error) {
      this.logger.error(
        `Error finding active timetable for teacher: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Get timetable data for a specific teacher
   *
   * @param teacherId The ID of the teacher
   * @param etablissementId The ID of the establishment (for security check)
   * @returns Filtered timetable data for the teacher
   */
  async getTimetableForTeacher(
    teacherId: string,
    etablissementId: string,
  ): Promise<any> {
    try {
      this.logger.debug(
        `Getting timetable for teacher ${teacherId} in establishment ${etablissementId}`,
      );

      // Get the active timetable for the establishment
      const timetable = await this.timetableRepository.findOne({
        where: {
          //isActive: true,
          etablissementId: etablissementId,
        },
        order: { createdAt: 'DESC' },
      });

      if (!timetable) {
        this.logger.warn(
          `No active timetable found for establishment ${etablissementId}`,
        );
        return { scheduleData: [] };
      }

      if (!timetable.data) {
        this.logger.warn(
          `Timetable found but data field is empty for establishment ${etablissementId}`,
        );
        return { scheduleData: [] };
      }

      // Check if we have the scheduleData field
      if (!timetable.data.scheduleData) {
        // Check if we have the result field with scheduleData (based on the JSON you shared)
        if (timetable.data.result && timetable.data.result.scheduleData) {
          console.log(
            `Found timetable with result.scheduleData containing ${timetable.data.result.scheduleData.length} class schedules`,
          );

          // Filter the timetable data to only include sessions for this teacher
          const teacherScheduleData = [];

          for (const classSchedule of timetable.data.result.scheduleData) {
            this.logger.debug(
              `Processing class schedule for class: ${classSchedule.class}`,
            );

            const filteredClassSchedule = {
              class: classSchedule.class,
            };

            // Process each day of the week
            const days = [
              'Monday',
              'Tuesday',
              'Wednesday',
              'Thursday',
              'Friday',
              'Saturday',
              'Sunday',
            ];

            for (const day of days) {
              if (!classSchedule[day] || !Array.isArray(classSchedule[day])) {
                filteredClassSchedule[day] = [];
                continue;
              }

              this.logger.debug(
                `Class ${classSchedule.class} has ${classSchedule[day].length} sessions on ${day}`,
              );

              // Log all sessions for this day to check teacherID values
              for (const session of classSchedule[day]) {
                this.logger.debug(
                  `Session on ${day}: teacherID=${session.teacherID}, subject=${session.subject}, time=${session.time}`,
                );
              }

              // Filter sessions for this teacher
              filteredClassSchedule[day] = classSchedule[day].filter(
                (session) => {
                  const hasTeacherID = !!session.teacherID;
                  const isMatchingTeacher =
                    hasTeacherID &&
                    session.teacherID.toString() === teacherId.toString();

                  this.logger.debug(
                    `Session check: hasTeacherID=${hasTeacherID}, isMatchingTeacher=${isMatchingTeacher}, session.teacherID=${session.teacherID}, teacherId=${teacherId}`,
                  );

                  return hasTeacherID && isMatchingTeacher;
                },
              );

              this.logger.debug(
                `Filtered ${filteredClassSchedule[day].length} sessions for teacher ${teacherId} on ${day}`,
              );
            }

            // Only add class schedules that have at least one session for this teacher
            const hasTeacherSessions = days.some(
              (day) =>
                filteredClassSchedule[day] &&
                filteredClassSchedule[day].length > 0,
            );

            this.logger.debug(
              `Class ${classSchedule.class} hasTeacherSessions: ${hasTeacherSessions}`,
            );

            if (hasTeacherSessions) {
              teacherScheduleData.push(filteredClassSchedule);
            }
          }

          this.logger.debug(
            `Returning ${teacherScheduleData.length} class schedules for teacher ${teacherId}`,
          );
          return { scheduleData: teacherScheduleData };
        } else {
          this.logger.warn(
            `Timetable found but scheduleData field is empty for establishment ${etablissementId}`,
          );
          return { scheduleData: [] };
        }
      }

      this.logger.debug(
        `Found timetable with ${timetable.data.scheduleData.length} class schedules`,
      );

      // Filter the timetable data to only include sessions for this teacher
      const teacherScheduleData = [];

      for (const classSchedule of timetable.data.scheduleData) {
        this.logger.debug(
          `Processing class schedule for class: ${classSchedule.class}`,
        );

        const filteredClassSchedule = {
          class: classSchedule.class,
        };

        // Process each day of the week
        const days = [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ];

        for (const day of days) {
          if (!classSchedule[day] || !Array.isArray(classSchedule[day])) {
            filteredClassSchedule[day] = [];
            continue;
          }

          this.logger.debug(
            `Class ${classSchedule.class} has ${classSchedule[day].length} sessions on ${day}`,
          );

          // Log all sessions for this day to check teacherID values
          for (const session of classSchedule[day]) {
            this.logger.debug(
              `Session on ${day}: teacherID=${session.teacherID}, subject=${session.subject}, time=${session.time}`,
            );
          }

          // Filter sessions for this teacher
          filteredClassSchedule[day] = classSchedule[day].filter((session) => {
            const hasTeacherID = !!session.teacherID;
            const isMatchingTeacher =
              hasTeacherID &&
              session.teacherID.toString() === teacherId.toString();

            this.logger.debug(
              `Session check: hasTeacherID=${hasTeacherID}, isMatchingTeacher=${isMatchingTeacher}, session.teacherID=${session.teacherID}, teacherId=${teacherId}`,
            );

            return hasTeacherID && isMatchingTeacher;
          });

          this.logger.debug(
            `Filtered ${filteredClassSchedule[day].length} sessions for teacher ${teacherId} on ${day}`,
          );
        }

        // Only add class schedules that have at least one session for this teacher
        const hasTeacherSessions = days.some(
          (day) =>
            filteredClassSchedule[day] && filteredClassSchedule[day].length > 0,
        );

        this.logger.debug(
          `Class ${classSchedule.class} hasTeacherSessions: ${hasTeacherSessions}`,
        );

        if (hasTeacherSessions) {
          teacherScheduleData.push(filteredClassSchedule);
        }
      }

      this.logger.debug(
        `Returning ${teacherScheduleData.length} class schedules for teacher ${teacherId}`,
      );
      return { scheduleData: teacherScheduleData };
    } catch (error) {
      this.logger.error(
        `Error getting timetable for teacher: ${error.message}`,
      );
      throw new InternalServerErrorException(
        'Failed to get timetable for teacher',
      );
    }
  }

  /**
   * Get timetable data for a specific student based on their class
   *
   * @param studentId The ID of the student
   * @param className The name of the student's class
   * @param etablissementId The ID of the establishment (for security check)
   * @returns Filtered timetable data for the student's class
   */
  async getTimetableForStudent(
    studentId: string,
    className: string,
    etablissementId: string,
  ): Promise<any> {
    try {
      this.logger.debug(
        `Getting timetable for student ${studentId} with class ${className} in establishment ${etablissementId}`,
      );

      // Get the active timetable for the establishment
      const timetable = await this.timetableRepository.findOne({
        where: {
          isActive: true,
          etablissementId: etablissementId,
        },
        order: { createdAt: 'DESC' },
      });

      if (!timetable) {
        this.logger.warn(
          `No active timetable found for establishment ${etablissementId}`,
        );
        return { scheduleData: [] };
      }

      this.logger.debug(`Found timetable: ${JSON.stringify(timetable.id)}`);

      // Check if we have data in the expected format
      if (!timetable.data) {
        this.logger.warn(`Timetable has no data field`);
        return { scheduleData: [] };
      }

      // Log the structure of the timetable data for debugging
      this.logger.debug(
        `Timetable data structure: ${Object.keys(timetable.data).join(', ')}`,
      );

      let scheduleData = [];

      // Try to find scheduleData in different possible locations in the JSON structure
      if (timetable.data.scheduleData) {
        this.logger.debug(
          `Found scheduleData array with ${timetable.data.scheduleData.length} items`,
        );
        scheduleData = timetable.data.scheduleData;
      } else if (timetable.data.result && timetable.data.result.scheduleData) {
        this.logger.debug(
          `Found result.scheduleData array with ${timetable.data.result.scheduleData.length} items`,
        );
        scheduleData = timetable.data.result.scheduleData;
      } else if (Array.isArray(timetable.data)) {
        this.logger.debug(
          `Timetable data is an array with ${timetable.data.length} items`,
        );
        scheduleData = timetable.data;
      } else {
        // If we can't find scheduleData in the expected places, try to search the entire JSON structure
        this.logger.debug(`Searching entire JSON structure for class data`);
        const jsonStr = JSON.stringify(timetable.data);

        // If the JSON contains the class name, we'll try to extract relevant data
        if (jsonStr.includes(className)) {
          this.logger.debug(
            `Found class name "${className}" in timetable data`,
          );

          // Try to find any object that has a class field matching our class name
          const classNameLower = className.toLowerCase();

          // Create a mock schedule data structure if we can't find the proper structure
          return {
            scheduleData: [
              {
                class: className,
                // Extract days and sessions from the JSON if possible
                // This is a simplified approach - in a real implementation, you'd parse the JSON more carefully
                ...this.extractClassScheduleFromJson(
                  timetable.data,
                  className,
                  classNameLower,
                ),
              },
            ],
          };
        }
      }

      if (!scheduleData || scheduleData.length === 0) {
        this.logger.warn(`No schedule data found in timetable`);
        return { scheduleData: [] };
      }

      // Try different matching strategies to find the student's class schedule
      const classNameLower = className.toLowerCase();

      // Log all class names in the schedule data for debugging
      const classNames = scheduleData
        .map((schedule) => schedule.class || 'unknown')
        .join(', ');
      this.logger.debug(`Available classes in schedule data: ${classNames}`);

      // 1. Try exact match
      let studentClassSchedule = scheduleData.find(
        (schedule) => schedule.class === className,
      );

      // 2. Try case-insensitive match
      if (!studentClassSchedule) {
        this.logger.debug(
          `No exact match for class "${className}", trying case-insensitive match`,
        );
        studentClassSchedule = scheduleData.find(
          (schedule) =>
            schedule.class && schedule.class.toLowerCase() === classNameLower,
        );
      }

      // 3. Try partial match
      if (!studentClassSchedule) {
        this.logger.debug(`No case-insensitive match, trying partial match`);
        studentClassSchedule = scheduleData.find(
          (schedule) =>
            (schedule.class &&
              schedule.class.toLowerCase().includes(classNameLower)) ||
            (schedule.class &&
              classNameLower.includes(schedule.class.toLowerCase())),
        );
      }

      // 4. Try matching by className field instead of class
      if (!studentClassSchedule) {
        this.logger.debug(`No match with class field, trying className field`);
        studentClassSchedule = scheduleData.find(
          (schedule) =>
            schedule.className === className ||
            (schedule.className &&
              schedule.className.toLowerCase() === classNameLower),
        );
      }

      if (!studentClassSchedule) {
        this.logger.warn(
          `Class ${className} not found in timetable for student ${studentId}`,
        );
        return { scheduleData: [] };
      }

      this.logger.debug(`Found class schedule for ${className}`);
      return { scheduleData: [studentClassSchedule] };
    } catch (error) {
      this.logger.error(
        `Error getting timetable for student: ${error.message}`,
      );
      throw new InternalServerErrorException(
        'Failed to get timetable for student',
      );
    }
  }

  /**
   * Helper method to extract class schedule from a complex JSON structure
   */
  private extractClassScheduleFromJson(
    data: any,
    className: string,
    classNameLower: string,
  ): any {
    const result = {};
    const days = [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ];

    // Function to recursively search for class data in the JSON
    const findClassData = (obj: any, path: string = '') => {
      if (!obj) return;

      if (typeof obj === 'object') {
        // Check if this object has a class property matching our class name
        if (
          obj.class === className ||
          (obj.class && obj.class.toLowerCase() === classNameLower) ||
          obj.className === className
        ) {
          return obj;
        }

        // Recursively search in all properties
        for (const key in obj) {
          const newPath = path ? `${path}.${key}` : key;
          const found = findClassData(obj[key], newPath);
          if (found) return found;
        }
      }

      return null;
    };

    // Try to find the class data
    const classData = findClassData(data);

    if (classData) {
      this.logger.debug(`Found class data for ${className} in JSON`);
      return classData;
    }

    // If we couldn't find structured class data, create a basic structure
    // with any day data we can find in the JSON
    days.forEach((day) => {
      // Look for day data anywhere in the JSON
      const dayData = this.findDayDataInJson(data, day);
      if (dayData && dayData.length > 0) {
        result[day] = dayData;
      } else {
        result[day] = []; // Empty array for days with no data
      }
    });

    return result;
  }

  /**
   * Helper method to find day data in a complex JSON structure
   */
  private findDayDataInJson(data: any, day: string): any[] {
    const sessions = [];

    // Function to recursively search for day data in the JSON
    const findDayData = (obj: any) => {
      if (!obj) return;

      if (typeof obj === 'object') {
        // Check if this is an array for the day we're looking for
        if (obj[day] && Array.isArray(obj[day])) {
          return obj[day];
        }

        // Recursively search in all properties
        for (const key in obj) {
          if (key === day && Array.isArray(obj[key])) {
            return obj[key];
          }

          const found = findDayData(obj[key]);
          if (found) return found;
        }
      }

      return null;
    };

    // Try to find the day data
    const dayData = findDayData(data);

    if (dayData) {
      this.logger.debug(`Found ${dayData.length} sessions for ${day} in JSON`);
      return dayData;
    }

    return sessions;
  }

  /**
   * Get a student's class name by their ID
   *
   * @param studentId The ID of the student
   * @param etablissementId The ID of the establishment (for security check)
   * @returns The name of the student's class
   */
  async getStudentClassName(
    studentId: string,
    etablissementId: string,
  ): Promise<string> {
    try {
      this.logger.debug(
        `Getting class name for student ${studentId} in establishment ${etablissementId}`,
      );

      // Find the student profile with their class relation
      const studentProfile = await this.studentProfileRepository.findOne({
        where: {
          userId: studentId,
          etablissementId: etablissementId,
        },
        relations: ['class'],
      });

      if (!studentProfile) {
        this.logger.warn(
          `Student profile ${studentId} not found in establishment ${etablissementId}`,
        );
        throw new NotFoundException(`Student ${studentId} not found`);
      }

      if (!studentProfile.class || !studentProfile.class.id) {
        this.logger.warn(`Student ${studentId} has no assigned class`);
        throw new NotFoundException(
          `Student ${studentId} has no assigned class`,
        );
      }

      // Get the class details
      const classEntity = await this.classRepository.findOne({
        where: {
          id: studentProfile.class.id,
        },
      });

      if (!classEntity) {
        this.logger.warn(
          `Class ${studentProfile.class.id} not found for student ${studentId}`,
        );
        throw new NotFoundException(`Class not found for student ${studentId}`);
      }

      const className = classEntity.name;
      this.logger.debug(
        `Found class name for student ${studentId}: ${className}`,
      );

      return className;
    } catch (error) {
      this.logger.error(
        `Error getting class name for student: ${error.message}`,
      );
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException(
        `Failed to get class name for student: ${error.message}`,
      );
    }
  }

  /**
   * Get timetable data for a student by their ID
   *
   * @param studentId The ID of the student
   * @param etablissementId The ID of the establishment (for security check)
   * @returns Filtered timetable data for the student's class
   */
  async getTimetableForStudentById(
    studentId: string,
    etablissementId: string,
  ): Promise<any> {
    try {
      this.logger.debug(
        `Getting timetable for student ${studentId} in establishment ${etablissementId}`,
      );

      // Get the student's class name
      const className = await this.getStudentClassName(
        studentId,
        etablissementId,
      );

      // Now get the timetable for this class
      return this.getTimetableForStudent(studentId, className, etablissementId);
    } catch (error) {
      this.logger.error(
        `Error getting timetable for student by ID: ${error.message}`,
      );
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException(
        `Failed to get timetable for student: ${error.message}`,
      );
    }
  }

  // Add a method to get all sessions for a class (class timetable)
  async getTimetableForClass(classId: string): Promise<any> {
    // Try to find the class
    const classEntity = await this.classRepository.findOne({
      where: { id: classId },
    });
    if (!classEntity) {
      return { scheduleData: [] };
    }
    // Find the active timetable for the class's establishment
    const timetable = await this.timetableRepository.findOne({
      where: { etablissementId: classEntity.etablissementId },
      order: { createdAt: 'DESC' },
    });
    if (!timetable || !timetable.data) {
      return { scheduleData: [] };
    }
    // Try to find the class schedule in the timetable data
    let scheduleData = [];
    if (timetable.data.scheduleData) {
      scheduleData = timetable.data.scheduleData.filter(
        (schedule: any) => schedule.class === classEntity.name,
      );
    }
    return { scheduleData };
  }

  /**
   * Get upcoming lesson information for a user (teacher, student, or parent)
   * @param userId The ID of the user
   * @param role The role of the user
   * @param etablissementId The establishment ID
   * @returns Upcoming lesson information with status
   */
  async getUpcomingLessonForUser(
    userId: string,
    role: Role,
    etablissementId: string,
  ): Promise<UpcomingLessonResponseDto> {
    try {
      this.logger.debug(`Starting getUpcomingLessonForUser for user: ${userId}, role: ${role}, establishment: ${etablissementId}`);
      
      // Get current time in Tunisia timezone
      const tunisiaTime = this.getCurrentTunisiaTime();
      const currentDay = this.getDayName(tunisiaTime.getDay());
      const currentTimeString = this.formatTime12Hour(tunisiaTime);
      const currentDateString = this.formatDateString(tunisiaTime);

      this.logger.debug(`Current Tunisia time: ${currentTimeString}, day: ${currentDay}, date: ${currentDateString}`);

      // Get active timetable for the establishment
      const timetable = await this.timetableRepository.findOne({
        where: { etablissementId, isActive: true },
        order: { createdAt: 'DESC' },
      });

      this.logger.debug(`Timetable query result: ${timetable ? 'found' : 'not found'}`);
      if (timetable) {
        this.logger.debug(`Timetable data structure: ${Object.keys(timetable.data || {}).join(', ')}`);
      }

      if (!timetable || !timetable.data) {
        return this.createFreePeriodResponse(currentTimeString, currentDay, currentDateString, 'No active timetable found');
      }

      // Handle different data structures - scheduleData might be nested under result
      let scheduleData = [];
      if (timetable.data.scheduleData) {
        scheduleData = timetable.data.scheduleData;
        this.logger.debug(`Found scheduleData with ${scheduleData.length} items`);
      } else if (timetable.data.result && timetable.data.result.scheduleData) {
        scheduleData = timetable.data.result.scheduleData;
        this.logger.debug(`Found result.scheduleData with ${scheduleData.length} items`);
      } else {
        this.logger.warn(`No schedule data found in timetable. Available keys: ${Object.keys(timetable.data).join(', ')}`);
        return this.createFreePeriodResponse(currentTimeString, currentDay, currentDateString, 'No schedule data found');
      }

      let targetClasses: string[] = [];
      let targetTeacherId: string | null = null;

      // Determine what classes/teachers to look for based on role
      try {
        switch (role) {
          case Role.TEACHER:
            targetTeacherId = userId;
            this.logger.debug(`Looking for lessons for teacher: ${targetTeacherId}`);
            break;
          case Role.STUDENT:
            const studentProfile = await this.studentProfileRepository.findOne({
              where: { userId },
              relations: ['class'],
            });
            if (studentProfile && studentProfile.class) {
              targetClasses = [studentProfile.class.name];
              this.logger.debug(`Looking for lessons for student class: ${targetClasses[0]}`);
            } else {
              this.logger.warn(`Student profile not found or no class assigned for user: ${userId}`);
            }
            break;
          case Role.PARENT:
            const parentProfile = await this.parentProfileRepository.findOne({
              where: { userId },
              relations: ['students', 'students.class'],
            });
            if (parentProfile && parentProfile.students) {
              targetClasses = parentProfile.students
                .filter(student => student.class)
                .map(student => student.class.name);
              this.logger.debug(`Looking for lessons for parent's children classes: ${targetClasses.join(', ')}`);
            } else {
              this.logger.warn(`Parent profile not found or no students assigned for user: ${userId}`);
            }
            break;
          default:
            throw new BadRequestException('Invalid role for upcoming lesson request');
        }
      } catch (error) {
        this.logger.error(`Error determining target classes/teacher: ${error.message}`);
        if (error instanceof BadRequestException) {
          throw error;
        }
        return this.createFreePeriodResponse(currentTimeString, currentDay, currentDateString, 'Error accessing user profile');
      }

      // Find current and upcoming lessons
      const lessons = this.findLessonsForTarget(
        scheduleData,
        targetTeacherId,
        targetClasses,
        role
      );

      // Check for current lesson
      const currentLesson = this.findCurrentLesson(lessons, tunisiaTime, currentDay);
      if (currentLesson) {
        return this.createHappeningNowResponse(currentLesson, currentTimeString, currentDay, currentDateString, tunisiaTime);
      }

      // Find next upcoming lesson
      const upcomingLesson = this.findNextUpcomingLesson(lessons, tunisiaTime, currentDay);
      if (upcomingLesson) {
        return this.createUpcomingResponse(upcomingLesson, currentTimeString, currentDay, currentDateString, tunisiaTime);
      }

      // No lessons found
      return this.createFreePeriodResponse(currentTimeString, currentDay, currentDateString, 'No upcoming lessons found');

    } catch (error) {
      this.logger.error(`Error getting upcoming lesson: ${error.message}`);
      throw new InternalServerErrorException('Failed to get upcoming lesson information');
    }
  }

  /**
   * Get current time in Tunisia timezone (Africa/Tunis)
   */
  private getCurrentTunisiaTime(): Date {
    return new Date(new Date().toLocaleString("en-US", {timeZone: "Africa/Tunis"}));
  }

  /**
   * Get day name from day number
   */
  private getDayName(dayNumber: number): string {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayNumber];
  }

  /**
   * Format time in 12-hour format
   */
  private formatTime12Hour(date: Date): string {
    return date.toLocaleString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Africa/Tunis'
    });
  }

  /**
   * Format date as YYYY-MM-DD
   */
  private formatDateString(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  /**
   * Find lessons for the target (teacher ID or class names)
   */
  private findLessonsForTarget(
    scheduleData: any[],
    targetTeacherId: string | null,
    targetClasses: string[],
    role: Role
  ): any[] {
    const lessons: any[] = [];

    try {
      if (!scheduleData || !Array.isArray(scheduleData)) {
        this.logger.warn('Schedule data is not an array or is undefined');
        return lessons;
      }

      for (const classSchedule of scheduleData) {
        if (!classSchedule || typeof classSchedule !== 'object') {
          continue;
        }

        // For students/parents, filter by class name
        if (role !== Role.TEACHER && targetClasses.length > 0) {
          if (!targetClasses.includes(classSchedule.class)) {
            continue;
          }
        }

        // Process each day of the week
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        for (const day of days) {
          const daySchedule = classSchedule[day];
          if (!daySchedule || !Array.isArray(daySchedule)) {
            continue;
          }

          for (const lesson of daySchedule) {
            if (!lesson || typeof lesson !== 'object') {
              continue;
            }

            // For teachers, filter by teacher ID
            if (role === Role.TEACHER) {
              if (!lesson.teacherID || lesson.teacherID.toString() !== targetTeacherId?.toString()) {
                continue;
              }
            }

            lessons.push({
              ...lesson,
              className: classSchedule.class,
              day,
            });
          }
        }
      }
    } catch (error) {
      this.logger.error(`Error finding lessons for target: ${error.message}`);
    }

    return lessons;
  }

  /**
   * Find if there's a lesson happening right now
   */
  private findCurrentLesson(lessons: any[], tunisiaTime: Date, currentDay: string): any | null {
    try {
      const currentHour = tunisiaTime.getHours().toString().padStart(2, '0');
      const currentMinute = tunisiaTime.getMinutes().toString().padStart(2, '0');
      const currentTimeString = `${currentHour}:${currentMinute}`;

      for (const lesson of lessons) {
        if (!lesson || lesson.day !== currentDay) continue;

        if (!lesson.time || typeof lesson.time !== 'string') continue;

        const timeParts = lesson.time.split(' => ');
        if (timeParts.length !== 2) continue;

        const [startTime, endTime] = timeParts;
        if (this.isTimeInRange(currentTimeString, startTime, endTime)) {
          return lesson;
        }
      }

      return null;
    } catch (error) {
      this.logger.error(`Error finding current lesson: ${error.message}`);
      return null;
    }
  }

  /**
   * Find the next upcoming lesson (today or future days)
   */
  private findNextUpcomingLesson(lessons: any[], tunisiaTime: Date, currentDay: string): any | null {
    try {
      const currentHour = tunisiaTime.getHours().toString().padStart(2, '0');
      const currentMinute = tunisiaTime.getMinutes().toString().padStart(2, '0');
      const currentTimeString = `${currentHour}:${currentMinute}`;
      const currentTimeMinutes = this.timeToMinutes(currentTimeString);

      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const currentDayIndex = days.indexOf(currentDay);

      let nearestLesson: any = null;
      let minTimeDifference = Infinity;

      // Check lessons for the next 7 days starting from today
      for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
        const dayIndex = (currentDayIndex + dayOffset) % 7;
        const dayName = days[dayIndex];

        for (const lesson of lessons) {
          if (!lesson || lesson.day !== dayName) continue;

          if (!lesson.time || typeof lesson.time !== 'string') continue;

          const timeParts = lesson.time.split(' => ');
          if (timeParts.length !== 2) continue;

          const [startTime] = timeParts;
          const lessonStartMinutes = this.timeToMinutes(startTime);

          let timeDifference: number;
          if (dayOffset === 0) {
            // Today - only consider lessons that haven't started yet
            if (lessonStartMinutes <= currentTimeMinutes) continue;
            timeDifference = lessonStartMinutes - currentTimeMinutes;
          } else {
            // Future days
            timeDifference = (dayOffset * 24 * 60) + lessonStartMinutes - currentTimeMinutes;
          }

          if (timeDifference < minTimeDifference) {
            minTimeDifference = timeDifference;
            nearestLesson = lesson;
          }
        }
      }

      return nearestLesson;
    } catch (error) {
      this.logger.error(`Error finding next upcoming lesson: ${error.message}`);
      return null;
    }
  }

  /**
   * Create response for a lesson happening now
   */
  private createHappeningNowResponse(
    lesson: any,
    currentTime: string,
    currentDay: string,
    date: string,
    tunisiaTime: Date
  ): UpcomingLessonResponseDto {
    try {
      if (!lesson || !lesson.time || typeof lesson.time !== 'string') {
        return this.createFreePeriodResponse(currentTime, currentDay, date, 'Invalid lesson data');
      }

      const timeParts = lesson.time.split(' => ');
      if (timeParts.length !== 2) {
        return this.createFreePeriodResponse(currentTime, currentDay, date, 'Invalid lesson time format');
      }

      const [startTime, endTime] = timeParts;
      const endTimeMinutes = this.timeToMinutes(endTime);
      const currentTimeMinutes = this.timeToMinutes(tunisiaTime.getHours().toString().padStart(2, '0') + ':' + tunisiaTime.getMinutes().toString().padStart(2, '0'));
      const minutesUntilEnd = Math.max(0, endTimeMinutes - currentTimeMinutes);

      return {
        status: LessonStatus.HAPPENING_NOW,
        subject: lesson.subject || 'Unknown Subject',
        teacher: lesson.teacher || 'Unknown Teacher',
        teacherId: lesson.teacherID || null,
        className: lesson.className || 'Unknown Class',
        room: lesson.salle || 'Unknown Room',
        day: lesson.day,
        timeSlot: `${this.convertTo12HourFormat(startTime)} => ${this.convertTo12HourFormat(endTime)}`,
        currentTime,
        currentDay,
        minutesUntil: minutesUntilEnd,
        message: `Your lesson is happening now! ${minutesUntilEnd} minutes remaining.`,
        date,
      };
    } catch (error) {
      this.logger.error(`Error creating happening now response: ${error.message}`);
      return this.createFreePeriodResponse(currentTime, currentDay, date, 'Error processing current lesson');
    }
  }

  /**
   * Create response for an upcoming lesson
   */
  private createUpcomingResponse(
    lesson: any,
    currentTime: string,
    currentDay: string,
    date: string,
    tunisiaTime: Date
  ): UpcomingLessonResponseDto {
    try {
      if (!lesson || !lesson.time || typeof lesson.time !== 'string') {
        return this.createFreePeriodResponse(currentTime, currentDay, date, 'Invalid lesson data');
      }

      const timeParts = lesson.time.split(' => ');
      if (timeParts.length !== 2) {
        return this.createFreePeriodResponse(currentTime, currentDay, date, 'Invalid lesson time format');
      }

      const [startTime, endTime] = timeParts;
      const lessonStartMinutes = this.timeToMinutes(startTime);
      const currentTimeMinutes = this.timeToMinutes(tunisiaTime.getHours().toString().padStart(2, '0') + ':' + tunisiaTime.getMinutes().toString().padStart(2, '0'));
      
      let minutesUntilStart: number;
      if (lesson.day === currentDay) {
        minutesUntilStart = Math.max(0, lessonStartMinutes - currentTimeMinutes);
      } else {
        // Calculate for different day
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const currentDayIndex = days.indexOf(currentDay);
        const lessonDayIndex = days.indexOf(lesson.day);
        let dayDifference = lessonDayIndex - currentDayIndex;
        if (dayDifference <= 0) dayDifference += 7;
        minutesUntilStart = Math.max(0, (dayDifference * 24 * 60) + lessonStartMinutes - currentTimeMinutes);
      }

      return {
        status: LessonStatus.UPCOMING,
        subject: lesson.subject || 'Unknown Subject',
        teacher: lesson.teacher || 'Unknown Teacher',
        teacherId: lesson.teacherID || null,
        className: lesson.className || 'Unknown Class',
        room: lesson.salle || 'Unknown Room',
        day: lesson.day,
        timeSlot: `${this.convertTo12HourFormat(startTime)} => ${this.convertTo12HourFormat(endTime)}`,
        currentTime,
        currentDay,
        minutesUntil: minutesUntilStart,
        message: `Your next lesson starts in ${minutesUntilStart} minutes.`,
        date,
      };
    } catch (error) {
      this.logger.error(`Error creating upcoming response: ${error.message}`);
      return this.createFreePeriodResponse(currentTime, currentDay, date, 'Error processing upcoming lesson');
    }
  }

  /**
   * Create response for free period
   */
  private createFreePeriodResponse(
    currentTime: string,
    currentDay: string,
    date: string,
    reason: string
  ): UpcomingLessonResponseDto {
    return {
      status: LessonStatus.FREE_PERIOD,
      currentTime,
      currentDay,
      message: `You have a free period. ${reason}`,
      date,
    };
  }

  /**
   * Convert 24-hour time to 12-hour format (from existing session service logic)
   */
  private convertTo12HourFormat(time24h: string): string {
    const parts = time24h.split(':').map(Number);
    const hours = parts[0];
    const minutes = parts[1] || 0;

    if (
      isNaN(hours) ||
      isNaN(minutes) ||
      hours < 0 ||
      hours > 23 ||
      minutes < 0 ||
      minutes > 59
    ) {
      this.logger.error(`Invalid time format: ${time24h}`);
      return time24h;
    }

    const ampm = hours >= 12 ? 'PM' : 'AM';
    const hour12 = hours % 12 || 12;
    const formattedMinutes = minutes.toString().padStart(2, '0');

    if (minutes === 0) {
      return `${hour12} ${ampm}`;
    } else {
      return `${hour12}:${formattedMinutes} ${ampm}`;
    }
  }

}
