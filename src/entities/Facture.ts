import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany } from 'typeorm';
import { Client } from './Client';
import { Compte } from './Compte';
import { FactureArticle } from './FactureArticle';
import { Paiement } from './Paiement';
import { PDF } from './PDF';
import { FacturXMeta } from './FacturXMeta';
import { Conditions } from './Conditions';

@Entity('Facture')
export class Facture {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Client, c => c.factures)
  client: Client;

  @ManyToOne(() => Compte, c => c.factures)
  compte: Compte;

  @Column({ length: 50, unique: true })
  numero_facture: string;

  @Column({ type: 'enum', enum: ['avoir','facture'] })
  type: string;

  @Column({ type: 'enum', enum: ['brouillon','finalise','publie','annule'] })
  etat: string;

  @Column({ type: 'enum', enum: ['cheque','virement','carte','autre'] })
  moyen_paiement: string;

  @Column({ type: 'datetime' })
  date_emission: Date;

  @Column({ type: 'datetime', nullable: true })
  publish_date: Date;

  @Column({ type: 'enum', enum: ['non_paye','partiellement_paye','paye'] })
  paid_status: string;

  @Column({ type: 'datetime', nullable: true })
  paid_date: Date;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  total_ht: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  total_tva: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  total_ttc: string;

  @Column({ length: 10 })
  devise: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @OneToMany(() => FactureArticle, fa => fa.facture)
  factureArticles: FactureArticle[];

  @OneToMany(() => Paiement, p => p.facture)
  paiements: Paiement[];

  @OneToMany(() => PDF, pdf => pdf.facture)
  pdfs: PDF[];

  @OneToMany(() => FacturXMeta, fx => fx.facture)
  facturxMetas: FacturXMeta[];

  @OneToMany(() => Conditions, c => c.facture)
  conditions: Conditions[];
}
