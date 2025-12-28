import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsBoolean, IsNumber, IsOptional, Length } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateCompteDto {
  @ApiProperty({ example: 1, description: 'Client ID' })
  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  clientId: number;

  @ApiProperty({ example: 'Entreprise ABC', description: 'Raison sociale' })
  @IsString()
  @IsNotEmpty()
  raison_sociale: string;

  @ApiProperty({ example: '12345678901234', description: 'SIRET (14 caractères)' })
  @IsString()
  @Length(14, 14, { message: 'SIRET doit contenir exactement 14 caractères' })
  @IsNotEmpty()
  siret: string;

  @ApiProperty({ example: 'Contact Principal', description: 'Destinataire de facture' })
  @IsString()
  @IsNotEmpty()
  destinataire_facture: string;

  @ApiProperty({ example: '123 Rue de Paris', description: 'Adresse ligne 1' })
  @IsString()
  @IsNotEmpty()
  adresse_ligne1: string;

  @ApiProperty({ example: 'Bâtiment A', description: 'Adresse ligne 2 (optionnelle)', required: false })
  @IsString()
  @IsOptional()
  adresse_ligne2?: string;

  @ApiProperty({ example: '75001', description: 'Code postal' })
  @IsString()
  @IsNotEmpty()
  code_postal: string;

  @ApiProperty({ example: 'Paris', description: 'Ville' })
  @IsString()
  @IsNotEmpty()
  ville: string;

  @ApiProperty({ example: 'France', description: 'Pays' })
  @IsString()
  @IsNotEmpty()
  pays: string;

  @ApiProperty({ example: '+33123456789', description: 'Téléphone (optionnel)', required: false })
  @IsString()
  @IsOptional()
  telephone?: string;

  @ApiProperty({ example: 'Commentaires sur le compte', description: 'Commentaire (optionnel)', required: false })
  @IsString()
  @IsOptional()
  commentaire?: string;

  @ApiProperty({ example: true, description: 'Compte actif ou non' })
  @IsBoolean()
  @IsOptional()
  actif?: boolean;
}