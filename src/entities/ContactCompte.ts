import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne } from 'typeorm';
import { Compte } from './Compte';

@Entity('ContactCompte')
export class ContactCompte {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Compte, c => c.contacts)
  compte: Compte;

  @Column({ length: 255 })
  nom: string;

  @Column({ length: 255 })
  email: string;

  @Column({ length: 50 })
  telephone: string;

  @CreateDateColumn()
  created_at: Date;
}
