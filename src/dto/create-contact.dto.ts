import { IsString, IsNotEmpty, IsEmail, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateContactDto {
  @ApiProperty({
    description: 'Nom du contact',
    example: 'Jean Dupont',
  })
  @IsString()
  @IsNotEmpty()
  @Length(1, 255)
  nom: string;

  @ApiProperty({
    description: 'Email du contact',
    example: 'jean.dupont@example.com',
  })
  @IsEmail()
  @IsNotEmpty()
  @Length(1, 255)
  email: string;

  @ApiProperty({
    description: 'Téléphone du contact',
    example: '0601020304',
  })
  @IsString()
  @IsNotEmpty()
  @Length(1, 50)
  telephone: string;
}

export class UpdateContactDto {
  @ApiProperty({
    description: 'Nom du contact',
    example: 'Jean Dupont',
    required: false,
  })
  @IsString()
  @Length(1, 255)
  nom?: string;

  @ApiProperty({
    description: 'Email du contact',
    example: 'jean.dupont@example.com',
    required: false,
  })
  @IsEmail()
  @Length(1, 255)
  email?: string;

  @ApiProperty({
    description: 'Téléphone du contact',
    example: '0601020304',
    required: false,
  })
  @IsString()
  @Length(1, 50)
  telephone?: string;
}

