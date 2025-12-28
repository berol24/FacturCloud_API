import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CompteService } from './compte.service';
import { CreateCompteDto } from '../dto/create-compte.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('comptes')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class CompteController {
  constructor(private readonly service: CompteService) {}

  @Get()
  @ApiOperation({ summary: 'List or find comptes (optional filter by siret)' })
  @ApiResponse({ status: 200, description: 'List of comptes or single compte' })
  async find(@Query('siret') siret?: string) {
    if (siret) {
      const found = await this.service.findBySiret(siret);
      return found ? found : [];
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
