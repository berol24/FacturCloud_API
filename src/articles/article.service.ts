import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Article } from '../entities/Article';
import { CreateArticleDto } from '../dto/create-article.dto';

@Injectable()
export class ArticleService {
  constructor(
    @InjectRepository(Article)
    private readonly repo: Repository<Article>,
  ) {}

  create(createDto: CreateArticleDto) {
    const ent = this.repo.create(createDto as any);
    return this.repo.save(ent);
  }

  findAll() {
    return this.repo.find();
  }
}
