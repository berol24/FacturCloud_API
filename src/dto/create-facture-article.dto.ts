import { IsOptional, IsString, IsNumber } from 'class-validator';

export class CreateFactureArticleDto {
  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  quantite?: number;

  @IsOptional()
  @IsNumber()
  prix_unitaire?: number;

  @IsOptional()
  @IsNumber()
  tva?: number;

  @IsOptional()
  @IsNumber()
  total_ligne_ht?: number;

  @IsOptional()
  @IsNumber()
  total_ligne_ttc?: number;

  @IsOptional()
  @IsNumber()
  articleId?: number;
}
