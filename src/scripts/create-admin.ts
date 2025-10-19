import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { Role } from '../auth/enums/role.enum';
import { Admin } from '../modules/user-managment/admin/entities/admin.entity';
import { Etablissement } from '../modules/etablissement/entities/etablissement.entity';
import { SuperAdmin } from '../modules/user-managment/super-admin/entities/super-admin.entity';

async function createAdmin() {
  console.log('Creating admin user...');

  // Create a new DataSource instance
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_DATABASE || 'jerid_school',
    entities: [__dirname + '/../**/*.entity{.ts,.js}'],
    synchronize: false,
    ssl:
      process.env.DB_SSL === 'true'
        ? {
            rejectUnauthorized: false,
            requestCert: true,
          }
        : false,
  });

  try {
    // Initialize the data source
    await dataSource.initialize();
    console.log('Database connection established');

    // First, check if we have an etablissement
    let etablissement = await dataSource.manager.findOne(Etablissement, {
      where: { name: 'Jerid School' },
    });

    if (!etablissement) {
      console.log(
        'No etablissement found. Creating a SuperAdmin and Etablissement first...',
      );

      // Create a SuperAdmin
      const superAdmin = new SuperAdmin({
        cin: '12345678',
        firstname: 'Super',
        lastname: 'Admin',
        email: 'superadmin@example.com',
        password: await hashPassword('password'),
        role: Role.SUPER_ADMIN,
        gender: 'Male',
        isActive: true,
        createdBy: uuidv4(),
        updatedBy: uuidv4(),
      });

      const savedSuperAdmin = await dataSource.manager.save(
        SuperAdmin,
        superAdmin,
      );
      console.log('SuperAdmin created:', savedSuperAdmin.email);

      // Create an Etablissement
      etablissement = new Etablissement();
      etablissement.name = 'Jerid School';
      etablissement.address = '123 Education St';
      etablissement.services = ['Education', 'Sports', 'Arts'];
      etablissement.isActive = true;
      etablissement.superAdmin = savedSuperAdmin;
      etablissement.createdBy = savedSuperAdmin.id;
      etablissement.updatedBy = savedSuperAdmin.id;

      etablissement = await dataSource.manager.save(
        Etablissement,
        etablissement,
      );
      console.log('Etablissement created:', etablissement.name);
    }

    // Now create the Admin
    const admin = new Admin({
      cin: '23456789',
      firstname: 'School',
      lastname: 'Admin',
      email: 'admin@example.com',
      password: await hashPassword('password'),
      role: Role.ADMIN,
      gender: 'Female',
      isActive: true,
      createdBy: etablissement.createdBy,
      updatedBy: etablissement.updatedBy,
    });
    admin.etablissement = etablissement;

    const savedAdmin = await dataSource.manager.save(Admin, admin);
    console.log('Admin created successfully:', savedAdmin.email);

    // Create a custom admin with provided details
    const customAdmin = new Admin({
      cin: '98765432',
      firstname: 'Custom',
      lastname: 'Admin',
      email: 'custom.admin@example.com',
      password: await hashPassword('Admin123!'),
      role: Role.ADMIN,
      gender: 'Male',
      isActive: true,
      createdBy: etablissement.createdBy,
      updatedBy: etablissement.updatedBy,
    });
    customAdmin.etablissement = etablissement;

    const savedCustomAdmin = await dataSource.manager.save(Admin, customAdmin);
    console.log('Custom Admin created successfully:', savedCustomAdmin.email);
  } catch (error) {
    console.error('Error creating admin:', error.message);
    if (error.detail) {
      console.error('Error detail:', error.detail);
    }
  } finally {
    // Close the database connection
    if (dataSource.isInitialized) {
      await dataSource.destroy();
      console.log('Database connection closed');
    }
  }
}

async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt();
  return bcrypt.hash(password, salt);
}

// Run the function
createAdmin()
  .then(() => {
    console.log('Script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Script failed:', error);
    process.exit(1);
  });
