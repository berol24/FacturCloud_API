import { Controller, Post, Body, Get, Param, UseGuards, HttpCode, BadRequestException } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { PaiementService } from './paiement.service';
import { CreatePaiementDto } from '../dto/create-paiement.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('paiements')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class PaiementController {
  constructor(private readonly service: PaiementService) {}

  @Post()
  @HttpCode(201)
  @ApiOperation({ summary: 'Create a new payment' })
  @ApiBody({ type: CreatePaiementDto })
  @ApiResponse({ status: 201, description: 'Payment created successfully' })
  async create(@Body() createDto: CreatePaiementDto) {
    // Validate enum values
    const validMoyens = ['cheque', 'virement', 'carte', 'autre'];
    if (!validMoyens.includes(createDto.moyen)) {
      throw new BadRequestException(`Invalid moyen. Must be one of: ${validMoyens.join(', ')}`);
    }
    return this.service.create(createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all payments' })
  @ApiResponse({ status: 200, description: 'List of all payments' })
  findAll() {
    return this.service.findAll();
  }

  @Get('facture/:factureId')
  @ApiOperation({ summary: 'Get payments by facture ID' })
  @ApiResponse({ status: 200, description: 'Payments for the specified facture' })
  findByFactureId(@Param('factureId') factureId: number) {
    return this.service.findByFactureId(factureId);
  }
}
