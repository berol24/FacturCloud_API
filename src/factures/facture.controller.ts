import { Controller, Post, Body, Get, Param, Req, BadRequestException, UseGuards, HttpCode, NotFoundException, Patch } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { FactureService } from './facture.service';
import { CreateFactureDto } from '../dto/create-facture.dto';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtService } from '@nestjs/jwt';
import { Facture } from '../entities/Facture';

@Controller('invoices')
// @UseGuards(JwtAuthGuard) // ⚠️ DÉSACTIVÉ pour tests locaux
// @ApiBearerAuth('JWT-auth')
export class FactureController {
  constructor(
    private readonly service: FactureService,
    private readonly jwtService: JwtService
  ) {}
  
  /**
   * Extrait l'utilisateur du token JWT depuis l'en-tête Authorization
   */
  private extractUserFromToken(req: Request): any {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return null;
      }
      
      const token = authHeader.substring(7);
      const decoded = this.jwtService.decode(token) as any;
      return decoded;
    } catch (error) {
      console.warn('Erreur lors du décodage du token:', error);
      return null;
    }
  }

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
    // ⚠️ MODE TEST : Pas de vérification d'auth
    const user = req.user;
    // Si pas de user, on utilise clientId=1 par défaut pour les tests
    if (!user && !dto.clientId) {
      console.log('⚠️ MODE TEST: Création sans authentification, utilisation clientId=1 par défaut');
      dto.clientId = 1;
    }
    // authorization: if not saas admin, user must belong to clientId
    if (user && !user.isSaasAdmin) {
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
  findAll(@Req() req: Request & { user?: any }) {
    // Essayer d'abord req.user (si le guard est activé)
    let user = req.user;
    
    // Si pas de user via guard, essayer d'extraire du token manuellement
    if (!user) {
      user = this.extractUserFromToken(req);
    }
    
    // Si pas d'utilisateur authentifié, retourner toutes les factures (mode test)
    if (!user) {
      console.log('⚠️ MODE TEST: Aucun utilisateur trouvé, retour de toutes les factures');
      return this.service.findAll();
    }
    
    console.log('🔍 [GET /factures] Utilisateur décodé du token:', JSON.stringify({
      sub: user.sub,
      email: user.email,
      isSaasAdmin: user.isSaasAdmin,
      clients: user.clients,
      type: user.type
    }, null, 2));
    
    // Si c'est un admin SaaS, retourner toutes les factures
    if (user.isSaasAdmin) {
      console.log('✅ Admin SaaS: retour de toutes les factures');
      return this.service.findAll();
    }
    
    // Si c'est un user (non-admin), retourner les factures de ses clients
    if (user.clients && Array.isArray(user.clients) && user.clients.length > 0) {
      const clientIds = user.clients.map((c: any) => c.clientId || c.id).filter((id: any) => id !== undefined);
      console.log('✅ User avec clients - IDs extraits:', clientIds);
      if (clientIds.length > 0) {
        return this.service.findByClientIds(clientIds);
      }
    }
    
    // Si c'est un client (clientId dans le token), retourner uniquement ses factures
    const clientId = user.clientId || user.sub;
    if (clientId && typeof clientId === 'number') {
      console.log('✅ Client direct avec ID:', clientId);
      return this.service.findByClientId(clientId);
    }
    
    // Par défaut, retourner un tableau vide si l'utilisateur n'a pas de clients associés
    console.log('⚠️ Utilisateur sans clients associés, retour tableau vide');
    return [];
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single invoice (facture) by ID or numero_facture' })
  @ApiResponse({ status: 200, description: 'Invoice found' })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  async findOne(@Param('id') id: string, @Req() req: Request & { user?: any }) {
    // Essayer d'abord comme ID numérique
    let invoiceId = parseInt(id, 10);
    let invoice: Facture | null = null;
    
    if (!isNaN(invoiceId)) {
      // Recherche par ID numérique
      invoice = await this.service.findOne(invoiceId);
    }
    
    // Si non trouvé, essayer comme numero_facture
    if (!invoice) {
      invoice = await this.service.findByNumeroFacture(id);
    }
    
    if (!invoice) {
      throw new NotFoundException(`Invoice with ID or numero_facture "${id}" not found`);
    }

    // Essayer d'abord req.user (si le guard est activé)
    let user = req.user;
    
    // Si pas de user via guard, essayer d'extraire du token manuellement
    if (!user) {
      user = this.extractUserFromToken(req);
    }

    // Vérifier les permissions si un utilisateur est connecté
    if (user) {
      // Si c'est un admin SaaS, autoriser l'accès
      if (user.isSaasAdmin) {
        return invoice;
      }

      // Si c'est un user (non-admin), vérifier que la facture appartient à un de ses clients
      if (user.clients && user.clients.length > 0) {
        const clientIds = user.clients.map((c: any) => c.clientId || c.id);
        if (invoice.client && clientIds.includes(invoice.client.id)) {
          return invoice;
        }
        throw new NotFoundException('Invoice not found or access denied');
      }

      // Si c'est un client, vérifier que c'est sa propre facture
      const clientId = user.clientId || user.sub;
      if (clientId && invoice.client && invoice.client.id === clientId) {
        return invoice;
      }
      
      throw new NotFoundException('Invoice not found or access denied');
    }

    // Si pas d'utilisateur, retourner la facture (mode test)
    return invoice;
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an invoice (facture)' })
  @ApiResponse({ status: 200, description: 'Invoice updated successfully' })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  async update(@Param('id') id: string, @Body() dto: any, @Req() req: Request & { user?: any }) {
    // Essayer d'abord comme ID numérique
    let invoiceId = parseInt(id, 10);
    let invoice: Facture | null = null;
    
    if (!isNaN(invoiceId)) {
      // Recherche par ID numérique
      invoice = await this.service.findOne(invoiceId);
    }
    
    // Si non trouvé, essayer comme numero_facture
    if (!invoice) {
      invoice = await this.service.findByNumeroFacture(id);
    }
    
    if (!invoice) {
      throw new NotFoundException(`Invoice with ID or numero_facture "${id}" not found`);
    }

    // Essayer d'abord req.user (si le guard est activé)
    let user = req.user;
    
    // Si pas de user via guard, essayer d'extraire du token manuellement
    if (!user) {
      user = this.extractUserFromToken(req);
    }

    // Vérifier les permissions si un utilisateur est connecté
    if (user) {
      // Si c'est un admin SaaS, autoriser la mise à jour
      if (user.isSaasAdmin) {
        return this.service.update(invoice.id, dto);
      }

      // Si c'est un user (non-admin), vérifier que la facture appartient à un de ses clients
      if (user.clients && user.clients.length > 0) {
        const clientIds = user.clients.map((c: any) => c.clientId || c.id);
        if (invoice.client && clientIds.includes(invoice.client.id)) {
          return this.service.update(invoice.id, dto);
        }
        throw new NotFoundException('Invoice not found or access denied');
      }

      // Si c'est un client, vérifier que c'est sa propre facture
      const clientId = user.clientId || user.sub;
      if (clientId && invoice.client && invoice.client.id === clientId) {
        return this.service.update(invoice.id, dto);
      }
      
      throw new NotFoundException('Invoice not found or access denied');
    }

    // Si pas d'utilisateur, permettre la mise à jour (mode test)
    return this.service.update(invoice.id, dto);
  }

  @Post(':id/finalize')
  @HttpCode(200)
  @ApiOperation({ summary: 'Finalize an invoice (change state to finalise)' })
  @ApiResponse({ status: 200, description: 'Invoice finalized successfully' })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  @ApiResponse({ status: 400, description: 'Invoice cannot be finalized' })
  async finalize(@Param('id') id: string, @Req() req: Request & { user?: any }) {
    // Recherche de la facture
    let invoiceId = parseInt(id, 10);
    let invoice: Facture | null = null;
    
    if (!isNaN(invoiceId)) {
      invoice = await this.service.findOne(invoiceId);
    }
    
    if (!invoice) {
      invoice = await this.service.findByNumeroFacture(id);
    }
    
    if (!invoice) {
      throw new NotFoundException(`Invoice with ID or numero_facture "${id}" not found`);
    }

    // Vérifier les permissions
    let user = req.user;
    if (!user) {
      user = this.extractUserFromToken(req);
    }

    if (user && !user.isSaasAdmin) {
      if (user.clients && user.clients.length > 0) {
        const clientIds = user.clients.map((c: any) => c.clientId || c.id);
        if (!invoice.client || !clientIds.includes(invoice.client.id)) {
          throw new NotFoundException('Invoice not found or access denied');
        }
      }
    }

    // Finaliser la facture
    return this.service.finalize(invoice.id);
  }

  @Post(':id/publish')
  @HttpCode(200)
  @ApiOperation({ summary: 'Publish an invoice (change state to publie)' })
  @ApiResponse({ status: 200, description: 'Invoice published successfully' })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  @ApiResponse({ status: 400, description: 'Invoice cannot be published' })
  async publish(@Param('id') id: string, @Req() req: Request & { user?: any }) {
    // Recherche de la facture
    let invoiceId = parseInt(id, 10);
    let invoice: Facture | null = null;
    
    if (!isNaN(invoiceId)) {
      invoice = await this.service.findOne(invoiceId);
    }
    
    if (!invoice) {
      invoice = await this.service.findByNumeroFacture(id);
    }
    
    if (!invoice) {
      throw new NotFoundException(`Invoice with ID or numero_facture "${id}" not found`);
    }

    // Vérifier les permissions
    let user = req.user;
    if (!user) {
      user = this.extractUserFromToken(req);
    }

    if (user && !user.isSaasAdmin) {
      if (user.clients && user.clients.length > 0) {
        const clientIds = user.clients.map((c: any) => c.clientId || c.id);
        if (!invoice.client || !clientIds.includes(invoice.client.id)) {
          throw new NotFoundException('Invoice not found or access denied');
        }
      }
    }

    // Publier la facture
    return this.service.publish(invoice.id);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cancel an invoice (change state to annule)' })
  @ApiResponse({ status: 200, description: 'Invoice cancelled successfully' })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  async cancel(@Param('id') id: string, @Req() req: Request & { user?: any }) {
    // Recherche de la facture
    let invoiceId = parseInt(id, 10);
    let invoice: Facture | null = null;
    
    if (!isNaN(invoiceId)) {
      invoice = await this.service.findOne(invoiceId);
    }
    
    if (!invoice) {
      invoice = await this.service.findByNumeroFacture(id);
    }
    
    if (!invoice) {
      throw new NotFoundException(`Invoice with ID or numero_facture "${id}" not found`);
    }

    // Vérifier les permissions
    let user = req.user;
    if (!user) {
      user = this.extractUserFromToken(req);
    }

    if (user && !user.isSaasAdmin) {
      if (user.clients && user.clients.length > 0) {
        const clientIds = user.clients.map((c: any) => c.clientId || c.id);
        if (!invoice.client || !clientIds.includes(invoice.client.id)) {
          throw new NotFoundException('Invoice not found or access denied');
        }
      }
    }

    // Annuler la facture
    return this.service.cancel(invoice.id);
  }
}
