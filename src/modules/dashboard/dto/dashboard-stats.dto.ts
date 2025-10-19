import { ApiProperty } from '@nestjs/swagger';

class CountStats {
  @ApiProperty({ description: 'Total count' })
  total: number;

  @ApiProperty({ description: 'Count of active items' })
  active?: number;

  @ApiProperty({ description: 'Count of inactive items' })
  inactive?: number;

  @ApiProperty({ description: 'Count of recently added items' })
  recentlyAdded?: number;
}

export class DashboardStatsDto {
  @ApiProperty({ description: 'Student statistics' })
  students: CountStats;

  @ApiProperty({ description: 'Teacher statistics' })
  teachers: CountStats;

  @ApiProperty({ description: 'Parent statistics' })
  parents: CountStats;

  @ApiProperty({ description: 'Class statistics' })
  classes: {
    total: number;
  };

  @ApiProperty({ description: 'Subject statistics' })
  subjects: {
    total: number;
  };

  @ApiProperty({ description: 'Classroom statistics' })
  classrooms: {
    total: number;
  };

  @ApiProperty({ description: 'Grade statistics' })
  grades: {
    total: number;
  };

  @ApiProperty({ description: 'Admin statistics' })
  admins: CountStats;

  @ApiProperty({ description: 'Attendance statistics' })
  attendance: {
    rate: number;
  };
}
