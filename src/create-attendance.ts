import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AttendanceService } from './modules/attendance/attendance.service';
import { CreateAttendanceDto } from './modules/attendance/dto/create-attendance.dto';
import { AttendanceStatus } from './modules/attendance/entities/attendance.entity';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    console.log('Starting attendance creation script...');

    // Get services
    const attendanceService = app.get(AttendanceService);

    // Create a test attendance record
    const dto = new CreateAttendanceDto();
    dto.studentId = 'YOUR_STUDENT_ID_HERE'; // Replace with an actual student ID from your database
    dto.date = new Date().toISOString().split('T')[0];
    dto.status = AttendanceStatus.PRESENT;

    console.log('Creating attendance record with:', dto);

    try {
      console.log('About to call attendanceService.create');
      const attendance = await attendanceService.create(dto);
      console.log('Attendance record created successfully:', attendance);
    } catch (error) {
      console.error('Error creating attendance record:', error.message);
      console.error('Error stack:', error.stack);
      if (error.query) {
        console.error('Query:', error.query);
        console.error('Parameters:', error.parameters);
      }
    }
  } catch (error) {
    console.error('An error occurred during the test:', error);
  } finally {
    await app.close();
  }
}

bootstrap();
