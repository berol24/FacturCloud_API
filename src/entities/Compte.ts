import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany } from 'typeorm';
import { Client } from './Client';
import { ContactCompte } from './ContactCompte';
import { Facture } from './Facture';

@Entity('Compte')
export class Compte {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Client, c => c.comptes)
  client: Client;

  @Column({ length: 255 })
  destinataire_facture: string;

  @Column({ length: 14 })
  siret: string;

  @Column({ length: 255 })
  raison_sociale: string;

  @Column({ length: 255 })
  adresse_ligne1: string;

  @Column({ length: 255, nullable: true })
  adresse_ligne2: string;

  @Column({ length: 20 })
  code_postal: string;

  @Column({ length: 100 })
  ville: string;

  @Column({ length: 100 })
  pays: string;

  @Column({ type: 'text', nullable: true })
  commentaire: string;

  @Column({ type: 'boolean' })
  actif: boolean;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @OneToMany(() => ContactCompte, cc => cc.compte)
  contacts: ContactCompte[];

  @OneToMany(() => Facture, f => f.compte)
  factures: Facture[];
}
