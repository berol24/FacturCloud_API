import { Controller, Post, Body, Get } from '@nestjs/common';
import { ArticleService } from './article.service';
import { CreateArticleDto } from '../dto/create-article.dto';

@Controller('articles')
export class ArticleController {
  constructor(private readonly service: ArticleService) {}

  @Post()
  create(@Body() dto: CreateArticleDto) {
    return this.service.create(dto);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }
}
