import { IsString, IsNotEmpty, IsEnum, IsNumber, IsOptional, IsDateString, IsObject, IsArray } from 'class-validator';
import { Type } from 'class-transformer';

export enum FactureType {
  AVOIR = 'avoir',
  FACTURE = 'facture',
}

export enum MoyenPaiement {
  CHEQUE = 'cheque',
  VIREMENT = 'virement',
  CARTE = 'carte',
  AUTRE = 'autre',
}

export class CreateFactureDto {
  @IsString()
  @IsOptional()
  numero_facture?: string;

  @IsEnum(FactureType)
  @IsNotEmpty()
  type: FactureType;

  @IsString()
  @IsOptional()
  etat?: string;

  @IsEnum(MoyenPaiement)
  @IsOptional()
  moyen_paiement?: MoyenPaiement;

  @IsDateString()
  @IsNotEmpty()
  date_emission: string;

  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  total_ht: number;

  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  total_tva: number;

  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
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

  // Objets optionnels pour mettre à jour les informations client/compte
  // ✅ Pas de @ValidateNested() car ce sont des objets inline sans classe DTO
  @IsObject()
  @IsOptional()
  client?: {
    nom?: string;
    siret?: string;
    raison_sociale?: string;
    adresse_ligne1?: string;
    adresse_ligne2?: string;
    code_postal?: string;
    ville?: string;
    pays?: string;
    email?: string;
    iban?: string;
    bic?: string;
  };

  @IsObject()
  @IsOptional()
  compte?: {
    destinataire_facture?: string;
    siret?: string;
    raison_sociale?: string;
    adresse_ligne1?: string;
    adresse_ligne2?: string;
    code_postal?: string;
    ville?: string;
    pays?: string;
  };

  // Articles optionnels
  @IsArray()
  @IsOptional()
  articles?: Array<{
    description?: string;
    quantite?: string;
    prix_unitaire?: string;
    tva?: string;
    total_ligne_ht?: string;
    total_ligne_ttc?: string;
    factureArticleId?: number;
    articleId?: number;
  }>;
}
