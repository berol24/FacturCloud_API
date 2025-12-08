import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany } from 'typeorm';
import { Client } from './Client';
import { FactureArticle } from './FactureArticle';
import { HistoriqueArticle } from './HistoriqueArticle';

@Entity('Article')
export class Article {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Client, c => c.articles)
  client: Client;

  @Column({ length: 255 })
  nom: string;

  @Column({ length: 50 })
  code: string;

  @Column({ type: 'enum', enum: ['unite','heure','kg','lot','service'] })
  unite: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  prix_unitaire: string;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  tva: string;

  @Column({ type: 'boolean' })
  actif: boolean;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @OneToMany(() => FactureArticle, fa => fa.article)
  factureArticles: FactureArticle[];

  @OneToMany(() => HistoriqueArticle, ha => ha.article)
  historiques: HistoriqueArticle[];
}
