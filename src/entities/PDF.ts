import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { Facture } from './Facture';

@Entity('PDF')
export class PDF {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Facture, f => f.pdfs)
  facture: Facture;

  @Column({ length: 255 })
  chemin_fichier: string;

  @Column({ length: 64 })
  hash_sha256: string;

  @Column()
  version: number;

  @CreateDateColumn()
  created_at: Date;
}
