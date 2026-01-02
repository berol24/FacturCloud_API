import { Controller, Post, Body, Get, UseGuards, Req, HttpCode, BadRequestException } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { ArticleService } from './article.service';
import { CreateArticleDto } from '../dto/create-article.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';


@Controller('articles')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class ArticleController {
  constructor(private readonly service: ArticleService) {}

  @Post()
  @HttpCode(201)
  @ApiOperation({ summary: 'Create a new article' })
  @ApiBody({
    description: 'Article creation data',
    type: CreateArticleDto,
    examples: {
      example1: {
        value: {
          libelle: 'Product A',
          unite: 'PIECE',
          price: 100.5,
          quantite: 5,
          tva: 20,
          withoutTva: false,
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Article created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(@Req() req: any, @Body() dto: CreateArticleDto) {
    // Validate enum values for unite
    const validUnites = ['unite', 'heure', 'kg', 'lot', 'service'];
    if (!validUnites.includes(dto.unite)) {
      throw new BadRequestException(`Invalid unite. Must be one of: ${validUnites.join(', ')}`);
    }
    // optionally check that user can create article for clientId
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all articles' })
  @ApiResponse({ status: 200, description: 'List of articles' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll() {
    return this.service.findAll();
  }
}
