// src/database/data-source.ts
import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { UserEntity } from '../gloabal/UserEntity';
import { AdminProfile } from '../modules/user-managment/admin/entities/admin-profile.entity';
import { ParentProfile } from '../modules/user-managment/parent/entities/parent-profile.entity';
import { StudentProfile } from '../modules/user-managment/student/entities/student-profile.entity';
import { TeacherProfile } from '../modules/user-managment/teacher/entities/teacher-profile.entity';
import { Etablissement } from '../modules/etablissement/entities/etablissement.entity';
import { Class } from '../modules/academic/class/entities/class.entity';
import { Grade } from '../modules/academic/grade/entities/grade.entity';
import { SuperAdminProfile } from '../modules/user-managment/super-admin/entities/super-admin-profile.entity';
import { JeridSchoolAdminProfile } from '../modules/user-managment/jerid-school-admin/entities/jerid-school-admin-profile.entity';
import { Subject } from '../modules/academic/subject/entities/subject.entity';
import { Classroom } from '../modules/academic/classroom/entities/classroom.entity';
import { Card } from '../modules/card/entities/card.entity';
import { Conversation } from '../modules/chat/entities/conversation.entity';
import { Message } from '../modules/chat/entities/message.entity';
import { Attendance } from '../modules/attendance/entities/attendance.entity';
import { Timetable } from '../modules/timetable/entities/timetable.entity';
import { Session } from '../modules/timetable/entities/session.entity';
import { Notification } from '../modules/notification/entities/notification.entity';
import { FlashcardDeck } from '../modules/flashcards/entities/flashcard-deck.entity';
import { FlashcardCard } from '../modules/flashcards/entities/flashcard-card.entity';
import { CardTemplate } from '../modules/card-template/entities/card-template.entity';
dotenv.config();

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: [
    UserEntity,
    AdminProfile,
    ParentProfile,
    StudentProfile,
    TeacherProfile,
    Etablissement,
    Class,
    Grade,
    SuperAdminProfile,
    JeridSchoolAdminProfile,
    Subject,
    Classroom,
    Card,
    Conversation,
    Message,
    Attendance,
    Timetable,
    Session,
    Notification,
    FlashcardDeck,
    FlashcardCard,
    CardTemplate,
  ],
  migrations: [path.join(__dirname, '../migrations/*{.ts,.js}')],
  migrationsRun: true, // Automatically run migrations
  synchronize: false, // Disable synchronize when running migrations
  logging: process.env.NODE_ENV === 'development',
  ssl:
    process.env.DB_SSL === 'true'
      ? {
          rejectUnauthorized: false,
          requestCert: true,
        }
      : false,
});
