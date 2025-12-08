import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Article } from './Article';
import { User } from './User';

@Entity('HistoriqueArticle')
export class HistoriqueArticle {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Article, a => a.historiques)
  article: Article;

  @ManyToOne(() => User, u => u.historiques)
  user: User;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'datetime' })
  date: Date;
}
