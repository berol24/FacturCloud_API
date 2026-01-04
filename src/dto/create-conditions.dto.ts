import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateConditionsDto {
  @ApiProperty({
    description: 'Description des conditions de paiement ou de livraison',
    example: 'Paiement à 30 jours fin de mois. Escompte de 2% pour paiement anticipé.',
  })
  @IsString()
  @IsNotEmpty()
  description: string;
}

