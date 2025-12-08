import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { Client } from './Client';
import { User } from './User';

@Entity('ClientUser')
export class ClientUser {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Client, c => c.clientUsers)
  client: Client;

  @ManyToOne(() => User, u => u.clientUsers)
  user: User;

  @Column({ type: 'enum', enum: ['Admin', 'Utilisateur'] })
  role: 'Admin' | 'Utilisateur';

  @CreateDateColumn()
  created_at: Date;
}
