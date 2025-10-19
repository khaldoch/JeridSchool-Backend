import { DataSource } from 'typeorm';
import { Etablissement } from '../../modules/etablissement/entities/etablissement.entity';
import { SuperAdmin } from '../../modules/user-managment/super-admin/entities/super-admin.entity';
import { Admin } from '../../modules/user-managment/admin/entities/admin.entity';
import { Teacher } from '../../modules/user-managment/teacher/entities/teacher.entity';
import { Parent } from '../../modules/user-managment/parent/entities/parent.entity';
import { Student } from '../../modules/user-managment/student/entities/student.entity';
import { Subject } from '../../modules/academic/subject/entities/subject.entity';
import { Grade } from '../../modules/academic/grade/entities/grade.entity';
import { Class } from '../../modules/academic/class/entities/class.entity';
import { JeridSchoolAdmin } from '../../modules/user-managment/jerid-school-admin/entities/jerid-school-admin.entity';
import { Role } from '@/auth/enums/role.enum';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';

export class InitialDatabaseSeed {
  constructor(private dataSource: DataSource) {}

  async run() {
    try {
      // Temporarily synchronize the database schema to create tables
      console.log('Synchronizing database schema to create tables...');
      await this.synchronizeDatabase();

      // Clear existing data
      await this.clearDatabase();

      // Create SuperAdmin
      const superAdmin = await this.createSuperAdmin();

      // Create Etablissement
      const etablissement = await this.createEtablissement(superAdmin);

      // Create Admin

      // Create Subjects
      const subjects = await this.createSubjects(etablissement);

      // Create Teachers
      const teachers = await this.createTeachers(etablissement);

      // Assign subjects to teachers
      await this.assignSubjectsToTeachers(teachers, subjects);

      // Create Grades
      const grades = await this.createGrades(etablissement);

      // Create Classes for each grade
      const classes = await this.createClasses(grades, teachers[0]);

      // Create Parents
      const parents = await this.createParents(etablissement);

      // Create multiple students for different classes
      await this.createStudents(etablissement, classes, parents);

      // Create JeridSchoolAdmin
      await this.createJeridSchoolAdmin(etablissement);

      console.log('Database seeded successfully!');
    } catch (error) {
      console.error('Error seeding database:', error.message);
      if (error.detail) {
        console.error('Error detail:', error.detail);
      }
      throw error;
    }
  }

  private async clearDatabase() {
    try {
      // Temporarily disable foreign key constraints
      await this.dataSource.query('SET session_replication_role = replica;');

      // Check if tables exist before attempting to delete
      const queryRunner = this.dataSource.createQueryRunner();

      // Order matters for foreign key constraints
      // Delete child tables first, then parent tables
      const tableNames = [
        'teacher_subjects', // Junction table first
        'student',
        'parent',
        'class',
        'grade',
        'teacher',
        'subject',
        'jerid_school_admin',
        'admin',
        'etablissement',
        'user',
      ];

      for (const tableName of tableNames) {
        try {
          const tableExists = await queryRunner.hasTable(tableName);
          if (tableExists) {
            console.log(`Table ${tableName} exists, clearing data...`);
            // Use TRUNCATE with CASCADE to handle foreign key constraints
            await this.dataSource.query(
              `TRUNCATE TABLE "${tableName}" CASCADE;`,
            );
          } else {
            console.log(`Table ${tableName} does not exist, skipping...`);
          }
        } catch (error) {
          console.error(`Error clearing table ${tableName}:`, error.message);
          // Continue with other tables
        }
      }

      // Re-enable foreign key constraints
      await this.dataSource.query('SET session_replication_role = DEFAULT;');

      await queryRunner.release();
    } catch (error) {
      console.error('Error clearing database:', error.message);
      // Continue with seeding even if clearing fails
    }
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt();
    return bcrypt.hash(password, salt);
  }

  private async createSuperAdmin(): Promise<SuperAdmin> {
    console.log('Creating SuperAdmin...');

    // Check if SuperAdmin already exists
    const existingSuperAdmin = await this.dataSource.manager.findOne(
      SuperAdmin,
      {
        where: { email: 'superadmin@example.com' },
      },
    );

    if (existingSuperAdmin) {
      console.log('SuperAdmin already exists, using existing one...');
      return existingSuperAdmin;
    }

    // Generate a UUID for createdBy and updatedBy
    const systemUuid = uuidv4();

    const superAdmin = new SuperAdmin({
      cin: '12345678',
      firstname: 'Super',
      lastname: 'Admin',
      email: 'superadmin@example.com',
      password: await this.hashPassword('password'),
      role: Role.SUPER_ADMIN,
      gender: 'Male',
      isActive: true,
      createdBy: systemUuid,
      updatedBy: systemUuid,
    });

    return this.dataSource.manager.save(SuperAdmin, superAdmin);
  }

  private async createEtablissement(
    superAdmin: SuperAdmin,
  ): Promise<Etablissement> {
    console.log('Creating Etablissement...');

    // Check if Etablissement already exists
    const existingEtablissement = await this.dataSource.manager.findOne(
      Etablissement,
      {
        where: { name: 'Jerid School' },
        relations: ['superAdmin'],
      },
    );

    if (existingEtablissement) {
      console.log('Etablissement already exists, using existing one...');
      return existingEtablissement;
    }

    const etablissement = new Etablissement();
    etablissement.name = 'Jerid School';
    etablissement.address = '123 Education St';
    etablissement.services = ['Education', 'Sports', 'Arts'];
    etablissement.isActive = true;
    etablissement.superAdmin = superAdmin;
    etablissement.createdBy = superAdmin.id;
    etablissement.updatedBy = superAdmin.id;

    return this.dataSource.manager.save(Etablissement, etablissement);
  }

  private async createAdmin(etablissement: Etablissement): Promise<Admin> {
    console.log('Creating Admin...');

    const admin = new Admin({
      cin: '23456789',
      firstname: 'School',
      lastname: 'Admin',
      email: 'admin@example.com',
      password: await this.hashPassword('password'),
      role: Role.ADMIN,
      gender: 'Female',
      isActive: true,
      createdBy: etablissement.createdBy,
      updatedBy: etablissement.updatedBy,
    });
    admin.etablissement = etablissement;

    return this.dataSource.manager.save(Admin, admin);
  }

  private async createJeridSchoolAdmin(
    etablissement: Etablissement,
  ): Promise<JeridSchoolAdmin> {
    console.log('Creating JeridSchoolAdmin...');

    const jeridSchoolAdmin = new JeridSchoolAdmin();
    jeridSchoolAdmin.cin = '87654321';
    jeridSchoolAdmin.firstname = 'Jerid';
    jeridSchoolAdmin.lastname = 'Admin';
    jeridSchoolAdmin.email = 'jeridadmin@example.com';
    jeridSchoolAdmin.password = await this.hashPassword('password');
    jeridSchoolAdmin.role = Role.JERID_SCHOOL_ADMIN;
    jeridSchoolAdmin.gender = 'Male';
    jeridSchoolAdmin.isActive = true;
    jeridSchoolAdmin.etablissementId = etablissement.id;
    jeridSchoolAdmin.createdBy = etablissement.createdBy;
    jeridSchoolAdmin.updatedBy = etablissement.updatedBy;

    return this.dataSource.manager.save(JeridSchoolAdmin, jeridSchoolAdmin);
  }

  private async createSubjects(
    etablissement: Etablissement,
  ): Promise<Subject[]> {
    console.log('Creating Subjects...');

    const subjects = [];
    const subjectNames = [
      'Mathematics',
      'Science',
      'History',
      'English',
      'Art',
    ];

    for (const name of subjectNames) {
      const subject = new Subject();
      subject.name = name;
      subject.teacherProfiles = [];
      subject.createdBy = etablissement.createdBy;
      subject.updatedBy = etablissement.updatedBy;

      subjects.push(subject);
    }

    return this.dataSource.manager.save(Subject, subjects);
  }

  private async createTeachers(
    etablissement: Etablissement,
  ): Promise<Teacher[]> {
    console.log('Creating Teachers...');

    const teachers = [];
    const teacherData = [
      { firstname: 'John', lastname: 'Doe', email: 'john.doe@example.com' },
      { firstname: 'Jane', lastname: 'Smith', email: 'jane.smith@example.com' },
      {
        firstname: 'Robert',
        lastname: 'Johnson',
        email: 'robert.johnson@example.com',
      },
    ];

    for (let i = 0; i < teacherData.length; i++) {
      const data = teacherData[i];
      const teacher = new Teacher({
        cin: `T${100000 + i}`,
        firstname: data.firstname,
        lastname: data.lastname,
        email: data.email,
        password: await this.hashPassword('password'),
        gender: i % 2 === 0 ? 'Male' : 'Female',
        isActive: true,
        title: 'Professor',
        subjects: [],
      });
      teacher.etablissement = etablissement;
      teacher.etablissementId = etablissement.id;
      teacher.createdBy = etablissement.createdBy;
      teacher.updatedBy = etablissement.updatedBy;

      teachers.push(teacher);
    }

    return this.dataSource.manager.save(Teacher, teachers);
  }

  private async assignSubjectsToTeachers(
    teachers: Teacher[],
    subjects: Subject[],
  ): Promise<void> {
    console.log('Assigning subjects to teachers...');

    // In the new composition model, we need to handle this differently
    // We'll need to create TeacherProfile entities and assign subjects to them
    const teacherProfiles = [];

    // Distribute subjects among teachers
    for (let i = 0; i < subjects.length; i++) {
      const teacher = teachers[i % teachers.length];
      const subject = subjects[i];

      // Find or create a teacher profile for this teacher
      let teacherProfile = teacherProfiles.find(
        (tp) => tp.userId === teacher.id,
      );

      if (!teacherProfile) {
        teacherProfile = {
          userId: teacher.id,
          subjects: [],
          etablissementId: teacher.etablissementId,
          createdBy: teacher.createdBy,
          updatedBy: teacher.updatedBy,
        };
        teacherProfiles.push(teacherProfile);
      }

      // Add the subject to the teacher profile
      teacherProfile.subjects.push(subject);
    }

    // For now, we'll just log this since we're transitioning to the new model
    console.log(
      `Would create ${teacherProfiles.length} teacher profiles with subjects`,
    );

    // In a real migration, we would save the teacher profiles here
    // await this.dataSource.manager.save(TeacherProfile, teacherProfiles);
  }

  private async createGrades(etablissement: Etablissement): Promise<Grade[]> {
    console.log('Creating Grades...');

    const grades = [];
    const gradeNames = ['Grade 1', 'Grade 2', 'Grade 3'];

    for (const name of gradeNames) {
      const grade = new Grade();
      grade.name = name;
      grade.createdBy = etablissement.createdBy;
      grade.updatedBy = etablissement.updatedBy;

      grades.push(grade);
    }

    return this.dataSource.manager.save(Grade, grades);
  }

  private async createClasses(
    grades: Grade[],
    teacher: Teacher,
  ): Promise<Class[]> {
    console.log('Creating Classes...');

    const classes = [];

    for (const grade of grades) {
      const classA = new Class();
      classA.name = `${grade.name} A`;
      classA.gradeId = grade.id;
      classA.supervisorId = teacher.id; // Changed from teacherId to supervisorId
      classA.createdBy = grade.createdBy;
      classA.updatedBy = grade.updatedBy;
      classA.grade = grade;

      const classB = new Class();
      classB.name = `${grade.name} B`;
      classB.gradeId = grade.id;
      classB.supervisorId = teacher.id; // Changed from teacherId to supervisorId
      classB.createdBy = grade.createdBy;
      classB.updatedBy = grade.updatedBy;
      classB.grade = grade;

      classes.push(classA, classB);
    }

    return this.dataSource.manager.save(Class, classes);
  }

  private async createParents(etablissement: Etablissement): Promise<Parent[]> {
    console.log('Creating Parents...');

    const parents = [];
    const parentData = [
      {
        firstname: 'Michael',
        lastname: 'Brown',
        email: 'michael.brown@example.com',
      },
      {
        firstname: 'Sarah',
        lastname: 'Davis',
        email: 'sarah.davis@example.com',
      },
      {
        firstname: 'David',
        lastname: 'Wilson',
        email: 'david.wilson@example.com',
      },
    ];

    for (let i = 0; i < parentData.length; i++) {
      const data = parentData[i];
      const parent = new Parent({
        cin: `P${200000 + i}`,
        firstname: data.firstname,
        lastname: data.lastname,
        email: data.email,
        password: await this.hashPassword('password'),
        role: Role.PARENT,
        gender: i % 2 === 0 ? 'Male' : 'Female',
        isActive: true,
        students: [],
      });

      parent.etablissementId = etablissement.id;
      parent.createdBy = etablissement.createdBy;
      parent.updatedBy = etablissement.updatedBy;

      parents.push(parent);
    }

    return this.dataSource.manager.save(Parent, parents);
  }

  private async createStudents(
    etablissement: Etablissement,
    classes: Class[],
    parents: Parent[],
  ): Promise<Student[]> {
    console.log('Creating Students...');

    const students = [];
    const studentData = [
      {
        firstname: 'Alice',
        lastname: 'Johnson',
        email: 'alice.johnson@example.com',
        classIndex: 0,
        parentIndex: 0,
      },
      {
        firstname: 'Bob',
        lastname: 'Smith',
        email: 'bob.smith@example.com',
        classIndex: 1,
        parentIndex: 1,
      },
      {
        firstname: 'Charlie',
        lastname: 'Brown',
        email: 'charlie.brown@example.com',
        classIndex: 2,
        parentIndex: 2,
      },
    ];

    for (let i = 0; i < studentData.length; i++) {
      const data = studentData[i];
      const classObj = classes[data.classIndex % classes.length];
      const parent = parents[data.parentIndex % parents.length];

      // All students are seeded with isPaid: false
      const student = new Student({
        cin: `S${300000 + i}`,
        firstname: data.firstname,
        lastname: data.lastname,
        email: data.email,
        password: await this.hashPassword('password'),
        role: Role.STUDENT,
        gender: i % 2 === 0 ? 'Female' : 'Male',
        isActive: true,
        gradeLevel: classObj.grade.name,
        enrolledDate: new Date(),
        isPaid: false,
      });

      student.etablissement = etablissement;
      student.etablissementId = etablissement.id;
      student.class = classObj;
      // In the composition model, we need to handle this differently
      // For backward compatibility, we'll continue to use the wrapper class
      student.parent = parent as any;
      student.createdBy = etablissement.createdBy;
      student.updatedBy = etablissement.updatedBy;

      students.push(student);

      // Add student reference to parent
      if (!parent.students) {
        parent.students = [];
      }
      // In the composition model, we need to handle this differently
      // For backward compatibility, we'll continue to use the wrapper class
      parent.students.push(student as any);
    }

    // Save students
    const savedStudents = await this.dataSource.manager.save(Student, students);

    // Update parents with their students
    await this.dataSource.manager.save(Parent, parents);

    return savedStudents;
  }

  private async synchronizeDatabase(): Promise<void> {
    try {
      await this.dataSource.synchronize(false); // Set to false to avoid dropping tables
    } catch (error) {
      console.error('Error synchronizing database:', error.message);
      // Continue anyway, we might be using migrations
    }
  }
}
