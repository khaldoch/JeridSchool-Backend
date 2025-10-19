import { ApiProperty } from '@nestjs/swagger';

export class SystemHealthDto {
  @ApiProperty({ description: 'Storage information' })
  storage: {
    used: number;
    total: number;
    unit: string;
  };

  @ApiProperty({ description: 'Record counts' })
  records: {
    total: number;
    students: number;
    teachers: number;
    parents: number;
    other: number;
  };

  @ApiProperty({ description: 'Backup information' })
  backups: {
    last: Date;
    next: Date;
    status: string;
  };

  @ApiProperty({ description: 'Performance metrics' })
  performance: {
    responseTime: number;
    unit: string;
    status: string;
  };
}
