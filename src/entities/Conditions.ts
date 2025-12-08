import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Facture } from './Facture';

@Entity('Conditions')
export class Conditions {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Facture, f => f.conditions)
  facture: Facture;

  @Column({ type: 'text' })
  description: string;
}
