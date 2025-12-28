import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateCompteDto {
  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  clientId: number;

  @IsString()
  @IsNotEmpty()
  destinataire_facture: string;

  @IsString()
  @IsNotEmpty()
  siret: string;

  @IsString()
  @IsNotEmpty()
  raison_sociale: string;

  @IsString()
  @IsNotEmpty()
  adresse_ligne1: string;

  @IsString()
  @IsOptional()
  adresse_ligne2?: string;

  @IsString()
  @IsNotEmpty()
  code_postal: string;

  @IsString()
  @IsNotEmpty()
  ville: string;

  @IsString()
  @IsNotEmpty()
  pays: string;

  @IsString()
  @IsOptional()
  commentaire?: string;

  @IsBoolean()
  @IsOptional()
  actif?: boolean;
}

