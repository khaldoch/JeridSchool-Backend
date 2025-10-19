import { Test, TestingModule } from '@nestjs/testing';
import { JeridSchoolAdminController } from './jerid-school-admin.controller';
import { JeridSchoolAdminService } from './jerid-school-admin.service';

describe('JeridSchoolAdminController', () => {
  let controller: JeridSchoolAdminController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JeridSchoolAdminController],
      providers: [JeridSchoolAdminService],
    }).compile();

    controller = module.get<JeridSchoolAdminController>(
      JeridSchoolAdminController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
