import { IsString, IsNotEmpty, IsEnum, IsNumber, IsBoolean, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';

export enum UniteType {
  UNITE = 'unite',
  HEURE = 'heure',
  KG = 'kg',
  LOT = 'lot',
  SERVICE = 'service',
}

export class CreateArticleDto {
  @IsString()
  @IsNotEmpty()
  nom: string;

  @IsString()
  @IsNotEmpty()
  code: string;

  @IsEnum(UniteType)
  unite: UniteType;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  prix_unitaire: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  tva: number;

  @Type(() => Boolean)
  @IsBoolean()
  actif: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  clientId?: number;
}
