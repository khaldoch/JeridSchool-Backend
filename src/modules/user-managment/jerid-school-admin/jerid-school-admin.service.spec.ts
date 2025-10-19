import { Test, TestingModule } from '@nestjs/testing';
import { JeridSchoolAdminService } from './jerid-school-admin.service';

describe('JeridSchoolAdminService', () => {
  let service: JeridSchoolAdminService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [JeridSchoolAdminService],
    }).compile();

    service = module.get<JeridSchoolAdminService>(JeridSchoolAdminService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
