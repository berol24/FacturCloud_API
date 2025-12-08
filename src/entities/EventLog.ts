import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Client } from './Client';
import { User } from './User';

@Entity('EventLog')
export class EventLog {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Client, c => c.eventLogs)
  client: Client;

  @ManyToOne(() => User, u => u.eventLogs)
  user: User;

  @Column({ type: 'enum', enum: ['Facture','Article','Compte','PDF','Paiement'] })
  entity_type: string;

  @Column()
  entity_id: number;

  @Column({ type: 'enum', enum: ['create','update','finalize','publish','cancel','download','pay'] })
  action: string;

  @Column({ type: 'text', nullable: true })
  details: string;

  @Column({ type: 'datetime' })
  timestamp: Date;
}
