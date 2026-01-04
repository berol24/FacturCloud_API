import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Article } from '../entities/Article';
import { Client } from '../entities/Client';
import { HistoriqueArticle } from '../entities/HistoriqueArticle';
import { User } from '../entities/User';
import { FactureArticle } from '../entities/FactureArticle';
import { Facture } from '../entities/Facture';
import { ArticleService } from './article.service';
import { ArticleController } from './article.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Article, Client, HistoriqueArticle, User, FactureArticle, Facture])],
  providers: [ArticleService],
  controllers: [ArticleController],
})
export class ArticleModule {}
