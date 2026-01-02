import { Controller, Post, Body, Get, Req, BadRequestException, UseGuards, HttpCode, Param, ParseIntPipe } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { FactureService } from './facture.service';
import { CreateFactureDto } from '../dto/create-facture.dto';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('factures')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class FactureController {
  constructor(private readonly service: FactureService) {}

  @Post()
  @HttpCode(201)
  @ApiOperation({ summary: 'Create a new invoice (facture)' })
  @ApiBody({
    description: 'Invoice creation data - non-admin users can only create for their own clients',
    type: CreateFactureDto,
    examples: {
      example1: {
        value: {
          clientId: 1,
          reference: 'INV-001',
          dateFacture: '2024-01-15',
          montantHT: 500,
          montantTTC: 600,
          typeFacture: 'FACTURE',
          statut: 'PENDING',
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Invoice created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input or unauthorized for this client' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async create(@Req() req: Request & { user?: any }, @Body() dto: CreateFactureDto) {
    // authorization: if not saas admin, user must belong to clientId
    const user = req.user;
    if (!user) throw new BadRequestException('User not authenticated');
    if (!user.isSaasAdmin) {
      const clientIds = (user.clients || []).map(c => c.clientId);
      if (!dto.clientId || !clientIds.includes(dto.clientId)) {
        throw new BadRequestException('You are not allowed to create facture for this client');
      }
    }
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all invoices (factures)' })
  @ApiResponse({ status: 200, description: 'List of invoices' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single invoice by ID' })
  @ApiResponse({ status: 200, description: 'Invoice details' })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }
}
