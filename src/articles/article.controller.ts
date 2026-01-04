import { Controller, Post, Body, Get, Put, Delete, Param, ParseIntPipe, UseGuards, Req, HttpCode, BadRequestException } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiBody, ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ArticleService } from './article.service';
import { CreateArticleDto } from '../dto/create-article.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Articles')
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
          nom: 'Prestation Web',
          code: 'PREST-001',
          unite: 'heure',
          prix_unitaire: 100.5,
          tva: 20,
          actif: true,
          clientId: 1,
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
    const userId = req.user?.sub;
    return this.service.create(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all articles' })
  @ApiResponse({ status: 200, description: 'List of articles' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(@Req() req: any) {
    const user = req.user;
    return this.service.findAll(user);
  }

  @Get('historique')
  @ApiOperation({ summary: 'Get all articles history' })
  @ApiResponse({ status: 200, description: 'List of all article modifications' })
  getAllHistorique(@Req() req: any) {
    const user = req.user;
    return this.service.getAllHistorique(user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get article by ID' })
  @ApiResponse({ status: 200, description: 'Article details' })
  @ApiResponse({ status: 404, description: 'Article not found' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update an article' })
  @ApiResponse({ status: 200, description: 'Article updated successfully' })
  @ApiResponse({ status: 404, description: 'Article not found' })
  update(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: Partial<CreateArticleDto>,
  ) {
    const userId = req.user?.sub;
    return this.service.update(id, dto, userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an article' })
  @ApiResponse({ status: 200, description: 'Article deleted successfully' })
  @ApiResponse({ status: 404, description: 'Article not found' })
  delete(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    const userId = req.user?.sub;
    return this.service.delete(id, userId);
  }

  @Get(':id/historique')
  @ApiOperation({ summary: 'Get history for an article' })
  @ApiResponse({ status: 200, description: 'List of article modifications' })
  @ApiResponse({ status: 404, description: 'Article not found' })
  getHistorique(@Param('id', ParseIntPipe) id: number) {
    return this.service.getHistorique(id);
  }
}
