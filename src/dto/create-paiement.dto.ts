import { IsString, IsNotEmpty, IsEnum, IsNumber, IsDateString, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export enum MoyenPaiement {
  CHEQUE = 'cheque',
  VIREMENT = 'virement',
  CARTE = 'carte',
  AUTRE = 'autre',
}

export class CreatePaiementDto {
  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  factureId: number;

  @IsDateString()
  @IsNotEmpty()
  date: string;

  @IsEnum(MoyenPaiement)
  moyen: MoyenPaiement;

  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  montant: number;

  @IsString()
  @IsNotEmpty()
  reference: string;
}
