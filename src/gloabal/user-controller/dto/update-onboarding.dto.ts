import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty } from 'class-validator';

export class UpdateOnboardingDto {
  @ApiProperty({
    description: 'The onboarding status of the user',
    example: false,
  })
  @IsBoolean()
  @IsNotEmpty()
  userOnboarding: boolean;
}
