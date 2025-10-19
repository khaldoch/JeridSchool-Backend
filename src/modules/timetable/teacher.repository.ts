import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Teacher } from '../user-managment/teacher/entities/teacher.entity';

@Injectable()
export class TeacherRepository {
  constructor(
    @InjectRepository(Teacher)
    private readonly repository: Repository<Teacher>,
  ) {}

  async findOne(options: any): Promise<Teacher | null> {
    return this.repository.findOne(options);
  }

  async find(): Promise<Teacher[]> {
    return this.repository.find();
  }
}
