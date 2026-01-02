import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CompteService } from './compte.service';
import { CreateCompteDto } from '../dto/create-compte.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('comptes')
// @UseGuards(JwtAuthGuard) // ⚠️ DÉSACTIVÉ pour tests locaux
// @ApiBearerAuth('JWT-auth')
export class CompteController {
  constructor(private readonly service: CompteService) {}

  @Get()
  @ApiOperation({ summary: 'List or find comptes (optional filter by siret or search)' })
  @ApiResponse({ status: 200, description: 'List of comptes or single compte' })
  async find(@Query('siret') siret?: string, @Query('search') search?: string) {
    if (siret) {
      console.log('[COMPTE CONTROLLER] Recherche par SIRET:', siret);
      const found = await this.service.findBySiret(siret);
      console.log('[COMPTE CONTROLLER] Résultat:', found ? 'Trouvé' : 'Non trouvé', found);
      return found ? [found] : [];
    }
    if (search) {
      console.log('[COMPTE CONTROLLER] Recherche par texte:', search);
      return this.service.search(search);
    }
    return this.service.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Create a new compte' })
  @ApiResponse({ status: 201, description: 'Compte created' })
  async create(@Body() dto: CreateCompteDto) {
    return this.service.create(dto);
  }
}
