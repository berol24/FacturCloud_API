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

  @Column({ length: 255 })
  nom: string;

  @Column({ length: 255, unique: true })
  email: string;

  @Column({ type: 'boolean', default: false })
  editeur_facture: boolean;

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
