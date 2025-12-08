import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { ClientUser } from './ClientUser';
import { HistoriqueArticle } from './HistoriqueArticle';
import { EventLog } from './EventLog';

@Entity('User')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 255 })
  prenom: string;

  @Column({ length: 255 })
  nom: string;

  @Column({ length: 255, unique: true })
  email: string;

  @Column({ name: 'password_hash', length: 255 })
  passwordHash: string;

  @Column({ type: 'boolean', default: true })
  actif: boolean;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @OneToMany(() => ClientUser, cu => cu.user)
  clientUsers: ClientUser[];

  @OneToMany(() => HistoriqueArticle, ha => ha.user)
  historiques: HistoriqueArticle[];

  @OneToMany(() => EventLog, e => e.user)
  eventLogs: EventLog[];
}
