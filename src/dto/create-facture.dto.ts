import { IsString, IsNotEmpty, IsEnum, IsNumber, IsOptional, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';

export enum FactureType {
  AVOIR = 'avoir',
  FACTURE = 'facture',
}

export class CreateFactureDto {
  @IsString()
  @IsNotEmpty()
  numero_facture: string;

  @IsEnum(FactureType)
  type: FactureType;

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  etat?: string;

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  moyen_paiement?: string;

  @IsDateString()
  date_emission: string;

  @Type(() => Number)
  @IsNumber()
  total_ht: number;

  @Type(() => Number)
  @IsNumber()
  total_tva: number;

  @Type(() => Number)
  @IsNumber()
  total_ttc: number;

  @IsString()
  @IsNotEmpty()
  devise: string;

  // ✅ Relations requises
  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  clientId: number;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  compteId?: number;
}
