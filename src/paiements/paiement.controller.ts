import { Controller, Post, Body, Get, Param, Delete, Patch, UseGuards, HttpCode, BadRequestException, ParseIntPipe } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiBody, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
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
  @ApiOperation({ 
    summary: 'Créer un nouveau paiement',
    description: 'Crée un paiement pour une facture et met à jour automatiquement l\'état de paiement de la facture'
  })
  @ApiBody({ type: CreatePaiementDto })
  @ApiResponse({ status: 201, description: 'Paiement créé avec succès' })
  @ApiResponse({ status: 400, description: 'Montant invalide ou facture non trouvée' })
  async create(@Body() createDto: CreatePaiementDto) {
    // Validate enum values
    const validMoyens = ['cheque', 'virement', 'carte', 'autre'];
    if (!validMoyens.includes(createDto.moyen)) {
      throw new BadRequestException(`Invalid moyen. Must be one of: ${validMoyens.join(', ')}`);
    }
    return this.service.create(createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Récupérer tous les paiements' })
  @ApiResponse({ status: 200, description: 'Liste de tous les paiements' })
  findAll() {
    return this.service.findAll();
  }

  @Get('facture/:factureId')
  @ApiOperation({ summary: 'Récupérer les paiements d\'une facture' })
  @ApiParam({ name: 'factureId', type: Number })
  @ApiResponse({ status: 200, description: 'Liste des paiements pour la facture spécifiée' })
  findByFactureId(@Param('factureId', ParseIntPipe) factureId: number) {
    return this.service.findByFactureId(factureId);
  }

  @Get('info/:factureId')
  @ApiOperation({ 
    summary: 'Récupérer les informations de paiement d\'une facture',
    description: 'Retourne le total payé, le montant restant, le statut de paiement et la liste des paiements'
  })
  @ApiParam({ name: 'factureId', type: Number })
  @ApiResponse({ status: 200, description: 'Informations de paiement de la facture' })
  @ApiResponse({ status: 404, description: 'Facture non trouvée' })
  getPaymentInfo(@Param('factureId', ParseIntPipe) factureId: number) {
    return this.service.getPaymentInfo(factureId);
  }

  @Patch('facture/:factureId/status')
  @HttpCode(200)
  @ApiOperation({ 
    summary: 'Mettre à jour manuellement l\'état de paiement d\'une facture',
    description: 'Met à jour le statut de paiement (non_paye, partiellement_paye, paye) et la date de paiement'
  })
  @ApiParam({ name: 'factureId', type: Number })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        paid_status: {
          type: 'string',
          enum: ['non_paye', 'partiellement_paye', 'paye'],
          description: 'Nouveau statut de paiement'
        },
        paid_date: {
          type: 'string',
          format: 'date-time',
          description: 'Date de paiement (optionnel, par défaut: date actuelle si paye)'
        }
      },
      required: ['paid_status']
    }
  })
  @ApiResponse({ status: 200, description: 'État de paiement mis à jour avec succès' })
  @ApiResponse({ status: 404, description: 'Facture non trouvée' })
  async updatePaymentStatus(
    @Param('factureId', ParseIntPipe) factureId: number,
    @Body() body: { paid_status: 'non_paye' | 'partiellement_paye' | 'paye'; paid_date?: string }
  ) {
    const paidDate = body.paid_date ? new Date(body.paid_date) : undefined;
    return this.service.updatePaymentStatus(factureId, body.paid_status, paidDate);
  }

  @Delete(':id')
  @HttpCode(200)
  @ApiOperation({ 
    summary: 'Supprimer un paiement',
    description: 'Supprime un paiement et met à jour automatiquement l\'état de paiement de la facture'
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Paiement supprimé avec succès' })
  @ApiResponse({ status: 404, description: 'Paiement non trouvé' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
