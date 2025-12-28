import { IsNotEmpty, IsEmail, IsString, MinLength, IsOptional, IsBoolean, Length, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateClientDto {
  @ApiProperty({ example: 'Bollore' })
  @IsNotEmpty()
  @IsString()
  nom: string;

  @ApiProperty({ example: 'contact@bollore.com' })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'SecurePassword123!', description: 'Mot de passe du compte' })
  @IsNotEmpty()
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({ example: true, description: 'Indique si le client peut éditer des factures', required: false })
  @IsOptional()
  @IsBoolean()
  editeur_facture?: boolean;

  @ApiProperty({ example: '12345678901234', description: 'Numéro SIRET à 14 chiffres', required: false })
  @IsOptional()
  @IsString()
  @Length(14, 14, { message: 'Le SIRET doit contenir exactement 14 chiffres' })
  @Matches(/^\d{14}$/, { message: 'Le SIRET doit contenir uniquement des chiffres' })
  siret?: string;

  @ApiProperty({ example: 'Bollore SAS', description: 'Raison sociale de l\'entreprise', required: false })
  @IsOptional()
  @IsString()
  raison_sociale?: string;

  @ApiProperty({ example: '25 Rue de la République', description: 'Première ligne d\'adresse', required: false })
  @IsOptional()
  @IsString()
  adresse_ligne1?: string;

  @ApiProperty({ example: 'Bâtiment A', description: 'Complément d\'adresse', required: false })
  @IsOptional()
  @IsString()
  adresse_ligne2?: string;

  @ApiProperty({ example: '75001', description: 'Code postal', required: false })
  @IsOptional()
  @IsString()
  @Length(5, 5, { message: 'Le code postal doit contenir 5 chiffres' })
  @Matches(/^\d{5}$/, { message: 'Le code postal doit contenir uniquement des chiffres' })
  code_postal?: string;

  @ApiProperty({ example: 'Paris', description: 'Ville', required: false })
  @IsOptional()
  @IsString()
  ville?: string;

  @ApiProperty({ example: 'France', description: 'Pays', required: false })
  @IsOptional()
  @IsString()
  pays?: string;

  @ApiProperty({ example: 'Client VIP', description: 'Commentaire ou notes', required: false })
  @IsOptional()
  @IsString()
  commentaire?: string;
}