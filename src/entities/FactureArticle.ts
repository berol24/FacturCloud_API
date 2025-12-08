import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Facture } from './Facture';
import { Article } from './Article';

@Entity('FactureArticle')
export class FactureArticle {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Facture, f => f.factureArticles)
  facture: Facture;

  @ManyToOne(() => Article, a => a.factureArticles)
  article: Article;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'decimal', precision: 12, scale: 3 })
  quantite: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  prix_unitaire: string;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  tva: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  total_ligne_ht: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  total_ligne_tva: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  total_ligne_ttc: string;
}
