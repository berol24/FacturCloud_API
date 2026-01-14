import {
  IsNotEmpty,
  IsEmail,
  IsString,
  MinLength,
  IsOptional,
  IsBoolean,
  Length,
  Matches,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateClientDto {
  // ========== INFORMATIONS USER ==========
  @ApiProperty({ example: 'Jean' })
  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  prenom: string;

  @ApiProperty({ example: 'Dupont' })
  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  nom: string;

  @ApiProperty({ example: 'jean.dupont@example.com' })
  @IsNotEmpty()
  @IsEmail()
  userEmail: string; // email du User

  @ApiProperty({ example: 'SecurePassword123!' })
  @IsNotEmpty()
  @IsString()
  @MinLength(8)
  password: string;

  // ========== INFORMATIONS CLIENT ==========
  @ApiProperty({ example: 'Entreprise Dupont SARL' })
  @IsNotEmpty()
  @IsString()
  nomClient: string;

  @ApiProperty({ example: 'contact@entreprise-dupont.com', required: false })
  @IsOptional()
  @IsEmail()
  clientEmail?: string; // email du Client

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  editeur_facture?: boolean;

  @ApiProperty({ example: '12345678901234', required: false })
  @IsOptional()
  @IsString()
  @Length(14, 14)
  @Matches(/^\d{14}$/)
  siret?: string;

  @ApiProperty({ example: 'Dupont SARL', required: false })
  @IsOptional()
  @IsString()
  raison_sociale?: string;

  @ApiProperty({ example: '25 Rue de la République', required: false })
  @IsOptional()
  @IsString()
  adresse_ligne1?: string;

  @ApiProperty({ example: 'Bâtiment A', required: false })
  @IsOptional()
  @IsString()
  adresse_ligne2?: string;

  @ApiProperty({ example: '75001', required: false })
  @IsOptional()
  @IsString()
  @Length(5, 5)
  @Matches(/^\d{5}$/)
  code_postal?: string;

  @ApiProperty({ example: 'Paris', required: false })
  @IsOptional()
  @IsString()
  ville?: string;

  @ApiProperty({ example: 'France', required: false })
  @IsOptional()
  @IsString()
  pays?: string;

  @ApiProperty({ example: 'Client VIP', required: false })
  @IsOptional()
  @IsString()
  commentaire?: string;

  @ApiProperty({ example: 'FR76 1234 5678 9012 3456 7890 123', required: false })
  @IsOptional()
  @IsString()
  @Length(15, 34)
  iban?: string;

  @ApiProperty({ example: 'BNPAFRPPXXX', required: false })
  @IsOptional()
  @IsString()
  @Length(8, 11)
  bic?: string;
}
