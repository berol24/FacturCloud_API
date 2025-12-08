import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { Facture } from './Facture';

@Entity('FacturXMeta')
export class FacturXMeta {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Facture, f => f.facturxMetas)
  facture: Facture;

  @Column({ type: 'enum', enum: ['BASIC','EN16931'] })
  profil: string;

  @Column({ type: 'text' })
  json: string;

  @CreateDateColumn()
  created_at: Date;
}
