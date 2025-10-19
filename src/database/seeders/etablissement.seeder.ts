import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Seeder } from 'nestjs-seeder';
import { Etablissement } from '../../modules/etablissement/entities/etablissement.entity';

@Injectable()
export class EtablissementSeeder implements Seeder {
  constructor(
    @InjectRepository(Etablissement)
    private readonly etablissementRepository: Repository<Etablissement>,
  ) {}

  async seed(): Promise<any> {
    const establishments = [
      {
        name: 'Jerid School Main Campus',
        address: '123 Education Street, Jerid',
        logo: 'https://example.com/logo1.png',
        url: 'https://jeridschool-main.edu',
        CMSContent: 'Welcome to Jerid School Main Campus',
        services: [
          'Primary Education',
          'Secondary Education',
          'Special Programs',
        ],
        isActive: true,
      },
      {
        name: 'Jerid School North Branch',
        address: '456 Learning Avenue, North Jerid',
        logo: 'https://example.com/logo2.png',
        url: 'https://jeridschool-north.edu',
        CMSContent: 'Welcome to Jerid School North Branch',
        services: ['Primary Education', 'After-School Programs'],
        isActive: true,
      },
      {
        name: 'Jerid International School',
        address: '789 Global Road, Jerid',
        logo: 'https://example.com/logo3.png',
        url: 'https://jeridschool-international.edu',
        CMSContent: 'Welcome to Jerid International School',
        services: [
          'International Curriculum',
          'Language Programs',
          'Cultural Exchange',
        ],
        isActive: true,
      },
    ];

    return await this.etablissementRepository.save(establishments);
  }

  async drop(): Promise<any> {
    return await this.etablissementRepository.delete({});
  }
}
