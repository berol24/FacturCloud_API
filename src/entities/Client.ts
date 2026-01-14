import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { ClientUser } from './ClientUser';
import { Compte } from './Compte';
import { Article } from './Article';
import { Facture } from './Facture';
import { EventLog } from './EventLog';

@Entity('Client')
export class Client {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255 })
  nom: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'boolean', default: false })
  editeur_facture: boolean;

  // Informations légales et administratives
  @Column({ type: 'varchar', length: 14, nullable: true })
  siret: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  raison_sociale: string | null;

  // Adresse complète
  @Column({ type: 'varchar', length: 255, nullable: true })
  adresse_ligne1: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  adresse_ligne2: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  code_postal: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  ville: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true, default: 'France' })
  pays: string | null;

  // Informations complémentaires
  @Column({ type: 'text', nullable: true })
  commentaire: string | null;

  // Informations bancaires
  @Column({ type: 'varchar', length: 34, nullable: true })
  iban: string | null;

  @Column({ type: 'varchar', length: 11, nullable: true })
  bic: string | null;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @OneToMany(() => ClientUser, cu => cu.client)
  clientUsers: ClientUser[];

  @OneToMany(() => Compte, c => c.client)
  comptes: Compte[];

  @OneToMany(() => Article, a => a.client)
  articles: Article[];

  @OneToMany(() => Facture, f => f.client)
  factures: Facture[];

  @OneToMany(() => EventLog, e => e.client)
  eventLogs: EventLog[];
}