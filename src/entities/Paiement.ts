import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { Facture } from './Facture';

@Entity('Paiement')
export class Paiement {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Facture, f => f.paiements)
  facture: Facture;

  @Column({ type: 'datetime' })
  date: Date;

  @Column({ type: 'enum', enum: ['cheque','virement','carte','autre'] })
  moyen: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  montant: string;

  @Column({ length: 100 })
  reference: string;

  @CreateDateColumn()
  created_at: Date;
}
