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
  devise: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  clientId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  compteId?: number;
}
