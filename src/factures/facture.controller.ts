import { Controller, Post, Body, Get, Param, Req, BadRequestException, UseGuards, HttpCode, NotFoundException, Patch, Res, Delete, ParseIntPipe } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiBody, ApiBearerAuth, ApiProduces } from '@nestjs/swagger';
import { FactureService } from './facture.service';
import { CreateFactureDto } from '../dto/create-facture.dto';
import { Request } from 'express';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtService } from '@nestjs/jwt';
import { Facture } from '../entities/Facture';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const PDFDocument = require('pdfkit');
import { PDFDocument as PDFLib, AFRelationship } from 'pdf-lib';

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

  // ═══════════════════════════════════════════════════════════════
  // ENDPOINT POUR JOURNAL D'ÉVÉNEMENTS
  // ⚠️ DOIT être AVANT @Get(':id') pour éviter que "logs" soit interprété comme un ID
  // ═══════════════════════════════════════════════════════════════

  @Get('logs/events')
  @ApiOperation({ summary: 'Obtenir le journal des événements' })
  @ApiResponse({ status: 200, description: 'Liste des événements' })
  async getEventLogs(
    @Req() req: Request & { user?: any }
  ) {
    const user = req.user || this.extractUserFromToken(req);
    
    // Si pas d'utilisateur, retourner tous les logs (mode test)
    if (!user) {
      console.log('⚠️ MODE TEST: Retour de tous les event logs');
      return this.service.getEventLogs(undefined, 100);
    }
    
    // Si admin, voir tous les logs
    if (user.isSaasAdmin) {
      return this.service.getEventLogs(undefined, 100);
    }
    
    // Sinon, filtrer par les clients de l'utilisateur
    if (user.clients && user.clients.length > 0) {
      const clientId = user.clients[0].clientId;
      return this.service.getEventLogs(clientId, 50);
    }
    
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
        
        // Vérifier si la facture appartient à un de ses clients
        if (invoice.client && clientIds.includes(invoice.client.id)) {
          // Vérifier si l'utilisateur a le rôle "Admin" (manager) pour ce client
          const clientUser = user.clients.find((c: any) => 
            (c.clientId || c.id) === invoice.client.id
          );
          
          // Si c'est un manager (Admin) pour ce client, autoriser la mise à jour
          // Les managers (Admin) peuvent toujours sauvegarder, même après déplacement de table
          if (clientUser && clientUser.role === 'Admin') {
            return this.service.update(invoice.id, dto);
          }
          
          // Les utilisateurs avec rôle "Utilisateur" peuvent aussi sauvegarder
          // (on autorise tous les utilisateurs ayant accès au client)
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

    // Vérifier les permissions et extraire le userId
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

    const userId = user?.sub;

    // Finaliser la facture
    return this.service.finalize(invoice.id, userId);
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

    // Vérifier les permissions et extraire le userId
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

    const userId = user?.sub;

    // Publier la facture
    return this.service.publish(invoice.id, userId);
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

    // Vérifier les permissions et extraire le userId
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

    const userId = user?.sub;

    // Annuler la facture
    return this.service.cancel(invoice.id, userId);
  }

  @Get(':id/pdf')
  @ApiOperation({ summary: 'Download invoice as PDF (Factur-X format)' })
  @ApiProduces('application/pdf')
  @ApiResponse({ status: 200, description: 'PDF file in Factur-X format' })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  @ApiResponse({ status: 400, description: 'Invoice must be published to download PDF' })
  async downloadPdf(
    @Param('id') id: string,
    @Req() req: Request & { user?: any },
    @Res() res: Response
  ) {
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

    // Vérifier que la facture est publiée
    if (invoice.etat !== 'publie') {
      throw new BadRequestException('Invoice must be published to download PDF. Current state: ' + invoice.etat);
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

    // Charger les conditions de la facture depuis la base de données
    const conditions = await this.service.getConditions(invoice.id);
    console.log('[PDF] 📋 Conditions chargées:', conditions.length);

    // Générer le XML Factur-X
    const facturXml = this.generateFacturXXml(invoice);

    // Générer le PDF en mémoire (pour pouvoir y ajouter le XML)
    const doc = new PDFDocument({ 
      size: 'A4', 
      margin: 40,
      info: {
        Title: `Facture ${invoice.numero_facture || invoice.id}`,
        Author: 'FacturCloud',
        Subject: 'Facture électronique - Format Factur-X',
        Keywords: 'facture, factur-x, invoice, xml',
        Creator: 'FacturCloud - Factur-X Generator',
        Producer: 'PDFKit + pdf-lib + Factur-X'
      }
    });

    // Collecter le PDF en mémoire
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    
    // Attendre la fin de la génération du PDF
    const pdfPromise = new Promise<Buffer>((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
    });

    // ============ DESIGN PROFESSIONNEL FACTUR-X ============
    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;
    const margin = 40;
    const contentWidth = pageWidth - 2 * margin;

    // Couleurs
    const black = '#000000';
    const darkGray = '#333333';
    const mediumGray = '#666666';
    const lightGray = '#999999';
    const veryLightGray = '#f5f5f5';
    const accentBlue = '#4A90D9';

    // ===== EN-TÊTE =====
    // Émetteur (gauche)
    const emetteur = invoice.client;
    const emetteurNom = emetteur?.raison_sociale || emetteur?.nom || 'ÉMETTEUR';
    
    doc.font('Helvetica-Bold').fontSize(14).fillColor(black);
    doc.text(emetteurNom.toUpperCase(), margin, margin);
    
    doc.font('Helvetica').fontSize(9).fillColor(mediumGray);
    let emetteurY = margin + 20;
    if (emetteur?.adresse_ligne1) {
      doc.text(emetteur.adresse_ligne1, margin, emetteurY);
      emetteurY += 12;
    }
    const emetteurCity = [emetteur?.code_postal, emetteur?.ville].filter(Boolean).join(' ');
    if (emetteurCity) {
      doc.text(emetteurCity + ', France', margin, emetteurY);
      emetteurY += 12;
    }

    // Destinataire (droite)
    const destinataire = invoice.compte;
    const destNom = destinataire?.destinataire_facture || destinataire?.raison_sociale || 'DESTINATAIRE';
    
    doc.font('Helvetica-Bold').fontSize(14).fillColor(black);
    doc.text(destNom.toUpperCase(), pageWidth / 2 + 20, margin, { align: 'right', width: contentWidth / 2 - 20 });
    
    doc.font('Helvetica').fontSize(9).fillColor(mediumGray);
    let destY = margin + 20;
    if (destinataire?.adresse_ligne1) {
      doc.text(destinataire.adresse_ligne1, pageWidth / 2 + 20, destY, { align: 'right', width: contentWidth / 2 - 20 });
      destY += 12;
    }
    const destCity = [destinataire?.code_postal, destinataire?.ville].filter(Boolean).join(' ');
    if (destCity) {
      doc.text(destCity + ', France', pageWidth / 2 + 20, destY, { align: 'right', width: contentWidth / 2 - 20 });
      destY += 12;
    }
    
    // SIRET destinataire
    if (destinataire?.siret) {
      destY += 5;
      doc.font('Helvetica').fontSize(9).fillColor(lightGray);
      doc.text('SIRET', pageWidth / 2 + 20, destY, { align: 'right', width: contentWidth / 2 - 20 });
      doc.font('Helvetica-Bold').fontSize(10).fillColor(darkGray);
      doc.text(destinataire.siret, pageWidth / 2 + 20, destY + 12, { align: 'right', width: contentWidth / 2 - 20 });
    }

    // ===== TITRE FACTURE =====
    const titleY = 130;
    doc.font('Helvetica-Bold').fontSize(28).fillColor(black);
    doc.text(`Facture ${invoice.numero_facture || 'F-' + invoice.id}`, margin, titleY);

    // Date d'émission (à droite du titre)
    doc.font('Helvetica').fontSize(10).fillColor(mediumGray);
    doc.text(`Émise le ${this.formatDateFr(invoice.date_emission || invoice.created_at)}`, margin, titleY + 35);

    // ===== LIGNE DE SÉPARATION =====
    doc.moveTo(margin, titleY + 60).lineTo(pageWidth - margin, titleY + 60).strokeColor('#e0e0e0').lineWidth(1).stroke();

    // ===== TABLEAU DES ARTICLES =====
    const tableStartY = titleY + 80;
    const colLibelle = margin;
    const colUnite = margin + 200;
    const colQte = margin + 260;
    const colPrixHT = margin + 320;
    const colTVA = margin + 400;
    const colTotalHT = pageWidth - margin - 80; // ✅ CORRECTION: Aligner à droite depuis la fin de la page

    // En-tête du tableau
    doc.font('Helvetica-Bold').fontSize(9).fillColor(accentBlue);
    doc.text('Libellé', colLibelle, tableStartY);
    doc.text('Unité', colUnite, tableStartY);
    doc.text('Quantité', colQte, tableStartY);
    doc.text('Prix u. HT', colPrixHT, tableStartY, { width: 80, align: 'right' });
    doc.text('TVA', colTVA, tableStartY);
    doc.text('Total HT', colTotalHT, tableStartY, { width: 80, align: 'right' });

    // Ligne sous l'en-tête
    doc.moveTo(margin, tableStartY + 15).lineTo(pageWidth - margin, tableStartY + 15).strokeColor('#e0e0e0').lineWidth(0.5).stroke();

    // Lignes d'articles
    let currentY = tableStartY + 25;
    const articles = invoice.factureArticles || [];
    const lineHeight = 45;

    for (const article of articles) {
      const desc = String(article.description || article.article?.nom || 'Article');
      const qty = Number(article.quantite) || 1;
      const price = Number(article.prix_unitaire) || 0;
      const tva = Number(article.tva) || 20;
      const totalHT = qty * price;

      // Titre de l'article
      doc.font('Helvetica-Bold').fontSize(10).fillColor(black);
      doc.text(desc, colLibelle, currentY, { width: 190 });

      // Unité, Qté, Prix, TVA, Total
      doc.font('Helvetica').fontSize(10).fillColor(darkGray);
      doc.text('', colUnite, currentY); // Unité vide par défaut
      doc.text(qty.toString(), colQte, currentY);
      const priceText = this.formatEuro(price);
      doc.text(priceText, colPrixHT, currentY, { width: 80, align: 'right' });
      doc.text(`${tva.toFixed(2)} %`, colTVA, currentY);
      doc.font('Helvetica-Bold').fillColor(black);
      // ✅ CORRECTION: Aligner à droite depuis colTotalHT pour éviter le "1/" devant les montants
      const totalHTText = this.formatEuro(totalHT);
      doc.text(totalHTText, colTotalHT, currentY, { align: 'right', width: 80 });

      // Ligne de séparation légère
      currentY += lineHeight;
      if (currentY < pageHeight - 200) {
        doc.moveTo(margin, currentY - 10).lineTo(pageWidth - margin, currentY - 10).strokeColor('#f0f0f0').lineWidth(0.5).stroke();
      }

      // Nouvelle page si nécessaire
      if (currentY > pageHeight - 250) {
        doc.addPage();
        currentY = margin;
      }
    }

    // ===== SECTION PAIEMENT ET TOTAUX =====
    const bottomSectionY = Math.max(currentY + 20, pageHeight - 220);

    // Échéance de paiement (gauche)
    doc.rect(margin, bottomSectionY, 200, 60).fill(veryLightGray);
    doc.font('Helvetica-Bold').fontSize(10).fillColor(accentBlue);
    doc.text('Échéance de paiement', margin + 15, bottomSectionY + 15);
    doc.font('Helvetica').fontSize(10).fillColor(darkGray);
    // ✅ CORRECTION: Ne pas afficher moyen_paiement (qui est "cheque", "virement", etc.)
    // Chercher une condition de paiement dans les conditions, sinon afficher "À réception"
    const conditionPaiement = conditions.find(c => 
      c.description && (
        c.description.toLowerCase().includes('paiement') || 
        c.description.toLowerCase().includes('échéance') ||
        c.description.toLowerCase().includes('jours')
      )
    );
    const echeanceText = conditionPaiement 
      ? conditionPaiement.description 
      : (invoice.moyen_paiement && !['cheque', 'virement', 'carte', 'autre'].includes(invoice.moyen_paiement.toLowerCase())
          ? invoice.moyen_paiement 
          : 'À réception.');
    doc.text(echeanceText, margin + 15, bottomSectionY + 32, { width: 170 });

    // Totaux (droite)
    const totalsX = pageWidth - margin - 200;
    const totalsWidth = 200;
    
    doc.font('Helvetica').fontSize(10).fillColor(mediumGray);
    doc.text('Total HT', totalsX, bottomSectionY, { width: 100 });
    doc.font('Helvetica-Bold').fillColor(black);
    // ✅ CORRECTION: Utiliser align: 'right' correctement pour éviter le "1/" devant
    const totalHTText = this.formatEuro(Number(invoice.total_ht) || 0);
    doc.text(totalHTText, totalsX + totalsWidth - 10, bottomSectionY, { align: 'right', width: totalsWidth });

    doc.font('Helvetica').fillColor(mediumGray);
    doc.text('TVA', totalsX, bottomSectionY + 20, { width: 100 });
    doc.font('Helvetica-Bold').fillColor(black);
    const totalTVAText = this.formatEuro(Number(invoice.total_tva) || 0);
    doc.text(totalTVAText, totalsX + totalsWidth - 10, bottomSectionY + 20, { align: 'right', width: totalsWidth });

    // Ligne avant Total TTC
    doc.moveTo(totalsX, bottomSectionY + 45).lineTo(totalsX + totalsWidth, bottomSectionY + 45).strokeColor(black).lineWidth(1).stroke();

    doc.font('Helvetica-Bold').fontSize(12).fillColor(black);
    doc.text('Total TTC', totalsX, bottomSectionY + 55, { width: 100 });
    const totalTTCText = this.formatEuro(Number(invoice.total_ttc) || 0);
    doc.text(totalTTCText, totalsX + totalsWidth - 10, bottomSectionY + 55, { align: 'right', width: totalsWidth });

    // ===== TERMES ET CONDITIONS =====
    const termsY = bottomSectionY + 90;
    doc.font('Helvetica-Bold').fontSize(8).fillColor(darkGray);
    doc.text('Termes et conditions', margin, termsY);
    doc.font('Helvetica').fontSize(7).fillColor(lightGray);
    
    // ✅ CORRECTION: Afficher les conditions de la base de données au lieu du texte par défaut
    if (conditions && conditions.length > 0) {
      let termsYCurrent = termsY + 12;
      for (const condition of conditions) {
        if (condition.description) {
          // Découper le texte en lignes si trop long (max 100 caractères par ligne)
          const maxWidth = pageWidth - 2 * margin;
          const lines = this.wrapText(condition.description, maxWidth, 7);
          for (const line of lines) {
            if (termsYCurrent > pageHeight - 80) {
              doc.addPage();
              termsYCurrent = margin + 20;
            }
            doc.text(line, margin, termsYCurrent, { width: maxWidth });
            termsYCurrent += 10;
          }
          termsYCurrent += 5; // Espace entre les conditions
        }
      }
    } else {
      // Texte par défaut si aucune condition
      doc.text('Aucune condition spécifique.', margin, termsY + 12);
    }

    // ===== PIED DE PAGE =====
    const footerY = pageHeight - 60;
    doc.moveTo(margin, footerY - 15).lineTo(pageWidth - margin, footerY - 15).strokeColor('#e0e0e0').lineWidth(0.5).stroke();

    // Infos émetteur en bas
    doc.font('Helvetica-Bold').fontSize(7).fillColor(darkGray);
    doc.text(emetteurNom.toUpperCase(), margin, footerY);
    doc.font('Helvetica').fontSize(7).fillColor(lightGray);
    
    const emetteurInfo: string[] = [];
    if (emetteur?.siret) emetteurInfo.push(`SIRET : ${emetteur.siret}`);
    if (emetteur?.email) emetteurInfo.push(emetteur.email);
    doc.text(emetteurInfo.join(' | '), margin, footerY + 10);

    // Mode de paiement et IBAN (milieu)
    doc.font('Helvetica-Bold').fontSize(7).fillColor(darkGray);
    doc.text('Mode de paiement', pageWidth / 2 - 50, footerY);
    doc.font('Helvetica').fontSize(7).fillColor(lightGray);
    // ✅ CORRECTION: Afficher le moyen de paiement seulement s'il est valide, sinon "Non spécifié"
    const moyenPaiementText = invoice.moyen_paiement && 
      !['cheque', 'virement', 'carte', 'autre'].includes(invoice.moyen_paiement.toLowerCase())
      ? invoice.moyen_paiement 
      : (invoice.moyen_paiement ? this.formatMoyenPaiement(invoice.moyen_paiement) : 'Non spécifié');
    doc.text(moyenPaiementText, pageWidth / 2 - 50, footerY + 10);

    // Numéro de page et version (droite)
    doc.font('Helvetica').fontSize(7).fillColor(lightGray);
    doc.text(`Facture ${invoice.numero_facture || invoice.id} • V1`, pageWidth - margin - 80, footerY + 10, { align: 'right', width: 80 });

    // ===== BADGE FACTUR-X =====
    doc.font('Helvetica').fontSize(6).fillColor(accentBlue);
    doc.text('📋 Format Factur-X (PDF + XML intégré)', pageWidth - margin - 120, footerY - 25, { align: 'right', width: 120 });

    // Finaliser le document PDFKit
    doc.end();

    // Attendre que le PDF soit généré
    const pdfBuffer = await pdfPromise;

    // Utiliser pdf-lib pour ajouter le XML Factur-X en pièce jointe
    const pdfDoc = await PDFLib.load(pdfBuffer);
    
    // Ajouter le fichier XML en pièce jointe
    await pdfDoc.attach(
      Buffer.from(facturXml, 'utf-8'),
      'factur-x.xml',
      {
        mimeType: 'application/xml',
        description: 'Factur-X XML Data (EN 16931)',
        afRelationship: AFRelationship.Data,
        creationDate: new Date(),
        modificationDate: new Date(),
      }
    );

    // Ajouter les métadonnées XMP pour Factur-X
    pdfDoc.setTitle(`Facture ${invoice.numero_facture || invoice.id}`);
    pdfDoc.setAuthor('FacturCloud');
    pdfDoc.setSubject('Facture électronique - Format Factur-X');
    pdfDoc.setKeywords(['facture', 'factur-x', 'invoice', 'xml', 'EN16931']);
    pdfDoc.setCreator('FacturCloud - Factur-X Generator');
    pdfDoc.setProducer('PDFKit + pdf-lib + Factur-X');

    // Générer le PDF final avec XML intégré
    const finalPdfBytes = await pdfDoc.save();

    // Envoyer la réponse
    const filename = `facture-${invoice.numero_facture || invoice.id}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', finalPdfBytes.length);
    res.send(Buffer.from(finalPdfBytes));
  }

  @Get(':id/xml')
  @ApiOperation({ summary: 'Download Factur-X XML data' })
  @ApiResponse({ status: 200, description: 'XML file' })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  async downloadXml(
    @Param('id') id: string,
    @Req() req: Request & { user?: any },
    @Res() res: Response
  ) {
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

    // Générer le XML Factur-X
    const xml = this.generateFacturXXml(invoice);

    const filename = `factur-x-${invoice.numero_facture || invoice.id}.xml`;
    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(xml);
  }

  /**
   * Génère le XML Factur-X conforme au standard EN 16931
   */
  private generateFacturXXml(invoice: Facture): string {
    const emetteur = invoice.client;
    const destinataire = invoice.compte;
    const articles = invoice.factureArticles || [];
    
    const issueDate = this.formatDateXml(invoice.date_emission || invoice.created_at);
    const dueDate = this.formatDateXml(invoice.date_emission || invoice.created_at);
    
    const totalHT = Number(invoice.total_ht) || 0;
    const totalTVA = Number(invoice.total_tva) || 0;
    const totalTTC = Number(invoice.total_ttc) || 0;

    // Calcul des lignes avec TVA
    const lignesXml = articles.map((article, index) => {
      const qty = Number(article.quantite) || 1;
      const price = Number(article.prix_unitaire) || 0;
      const tva = Number(article.tva) || 20;
      const lineTotal = qty * price;
      const lineTVA = lineTotal * (tva / 100);

      return `
        <ram:IncludedSupplyChainTradeLineItem>
          <ram:AssociatedDocumentLineDocument>
            <ram:LineID>${index + 1}</ram:LineID>
          </ram:AssociatedDocumentLineDocument>
          <ram:SpecifiedTradeProduct>
            <ram:Name>${this.escapeXml(article.description || article.article?.nom || 'Article')}</ram:Name>
          </ram:SpecifiedTradeProduct>
          <ram:SpecifiedLineTradeAgreement>
            <ram:NetPriceProductTradePrice>
              <ram:ChargeAmount>${price.toFixed(2)}</ram:ChargeAmount>
            </ram:NetPriceProductTradePrice>
          </ram:SpecifiedLineTradeAgreement>
          <ram:SpecifiedLineTradeDelivery>
            <ram:BilledQuantity unitCode="C62">${qty}</ram:BilledQuantity>
          </ram:SpecifiedLineTradeDelivery>
          <ram:SpecifiedLineTradeSettlement>
            <ram:ApplicableTradeTax>
              <ram:TypeCode>VAT</ram:TypeCode>
              <ram:CategoryCode>S</ram:CategoryCode>
              <ram:RateApplicablePercent>${tva.toFixed(2)}</ram:RateApplicablePercent>
            </ram:ApplicableTradeTax>
            <ram:SpecifiedTradeSettlementLineMonetarySummation>
              <ram:LineTotalAmount>${lineTotal.toFixed(2)}</ram:LineTotalAmount>
            </ram:SpecifiedTradeSettlementLineMonetarySummation>
          </ram:SpecifiedLineTradeSettlement>
        </ram:IncludedSupplyChainTradeLineItem>`;
    }).join('');

    return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100"
  xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100"
  xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100"
  xmlns:xs="http://www.w3.org/2001/XMLSchema"
  xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
  
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter>
      <ram:ID>urn:factur-x.eu:1p0:basic</ram:ID>
    </ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  
  <rsm:ExchangedDocument>
    <ram:ID>${this.escapeXml(invoice.numero_facture || 'F-' + invoice.id)}</ram:ID>
    <ram:TypeCode>380</ram:TypeCode>
    <ram:IssueDateTime>
      <udt:DateTimeString format="102">${issueDate}</udt:DateTimeString>
    </ram:IssueDateTime>
  </rsm:ExchangedDocument>
  
  <rsm:SupplyChainTradeTransaction>
    ${lignesXml}
    
    <ram:ApplicableHeaderTradeAgreement>
      <ram:SellerTradeParty>
        <ram:Name>${this.escapeXml(emetteur?.raison_sociale || emetteur?.nom || 'Émetteur')}</ram:Name>
        ${emetteur?.siret ? `<ram:SpecifiedLegalOrganization><ram:ID schemeID="0002">${emetteur.siret}</ram:ID></ram:SpecifiedLegalOrganization>` : ''}
        <ram:PostalTradeAddress>
          ${emetteur?.adresse_ligne1 ? `<ram:LineOne>${this.escapeXml(emetteur.adresse_ligne1)}</ram:LineOne>` : ''}
          ${emetteur?.code_postal ? `<ram:PostcodeCode>${emetteur.code_postal}</ram:PostcodeCode>` : ''}
          ${emetteur?.ville ? `<ram:CityName>${this.escapeXml(emetteur.ville)}</ram:CityName>` : ''}
          <ram:CountryID>FR</ram:CountryID>
        </ram:PostalTradeAddress>
        ${emetteur?.email ? `<ram:URIUniversalCommunication><ram:URIID schemeID="EM">${this.escapeXml(emetteur.email)}</ram:URIID></ram:URIUniversalCommunication>` : ''}
      </ram:SellerTradeParty>
      
      <ram:BuyerTradeParty>
        <ram:Name>${this.escapeXml(destinataire?.destinataire_facture || destinataire?.raison_sociale || 'Destinataire')}</ram:Name>
        ${destinataire?.siret ? `<ram:SpecifiedLegalOrganization><ram:ID schemeID="0002">${destinataire.siret}</ram:ID></ram:SpecifiedLegalOrganization>` : ''}
        <ram:PostalTradeAddress>
          ${destinataire?.adresse_ligne1 ? `<ram:LineOne>${this.escapeXml(destinataire.adresse_ligne1)}</ram:LineOne>` : ''}
          ${destinataire?.code_postal ? `<ram:PostcodeCode>${destinataire.code_postal}</ram:PostcodeCode>` : ''}
          ${destinataire?.ville ? `<ram:CityName>${this.escapeXml(destinataire.ville)}</ram:CityName>` : ''}
          <ram:CountryID>FR</ram:CountryID>
        </ram:PostalTradeAddress>
      </ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    
    <ram:ApplicableHeaderTradeDelivery/>
    
    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>
      ${invoice.moyen_paiement ? `<ram:SpecifiedTradePaymentTerms><ram:Description>${this.escapeXml(invoice.moyen_paiement)}</ram:Description></ram:SpecifiedTradePaymentTerms>` : ''}
      <ram:ApplicableTradeTax>
        <ram:CalculatedAmount>${totalTVA.toFixed(2)}</ram:CalculatedAmount>
        <ram:TypeCode>VAT</ram:TypeCode>
        <ram:BasisAmount>${totalHT.toFixed(2)}</ram:BasisAmount>
        <ram:CategoryCode>S</ram:CategoryCode>
        <ram:RateApplicablePercent>20.00</ram:RateApplicablePercent>
      </ram:ApplicableTradeTax>
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount>${totalHT.toFixed(2)}</ram:LineTotalAmount>
        <ram:TaxBasisTotalAmount>${totalHT.toFixed(2)}</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="EUR">${totalTVA.toFixed(2)}</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>${totalTTC.toFixed(2)}</ram:GrandTotalAmount>
        <ram:DuePayableAmount>${totalTTC.toFixed(2)}</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>`;
  }

  private formatDateFr(date: Date | string | undefined): string {
    if (!date) return 'N/A';
    const d = new Date(date);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  private formatDateXml(date: Date | string | undefined): string {
    if (!date) return new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const d = new Date(date);
    return d.toISOString().slice(0, 10).replace(/-/g, '');
  }

  private formatEuro(amount: number): string {
    return new Intl.NumberFormat('fr-FR', { 
      style: 'currency', 
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  }

  /**
   * Découpe un texte en lignes pour l'affichage dans le PDF
   */
  private wrapText(text: string, maxWidth: number, fontSize: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      // Estimation approximative : 1 caractère = fontSize * 0.6 pixels
      const estimatedWidth = testLine.length * fontSize * 0.6;
      
      if (estimatedWidth > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    
    if (currentLine) {
      lines.push(currentLine);
    }
    
    return lines;
  }

  /**
   * Formate le moyen de paiement pour l'affichage
   */
  private formatMoyenPaiement(moyen: string): string {
    const mapping: Record<string, string> = {
      'cheque': 'Chèque',
      'virement': 'Virement bancaire',
      'carte': 'Carte bancaire',
      'autre': 'Autre'
    };
    return mapping[moyen.toLowerCase()] || moyen;
  }

  private escapeXml(str: string | undefined): string {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  // ═══════════════════════════════════════════════════════════════
  // ENDPOINTS POUR PAIEMENTS
  // ═══════════════════════════════════════════════════════════════

  @Post(':id/paiements')
  @HttpCode(201)
  @ApiOperation({ summary: 'Ajouter un paiement pour une facture' })
  @ApiBody({
    description: 'Données du paiement',
    schema: {
      type: 'object',
      required: ['moyen', 'montant', 'reference'],
      properties: {
        moyen: { 
          type: 'string', 
          enum: ['cheque', 'virement', 'carte', 'autre'],
          description: 'Moyen de paiement',
          example: 'virement'
        },
        montant: { 
          type: 'number',
          description: 'Montant du paiement en euros',
          example: 500.00
        },
        reference: { 
          type: 'string',
          description: 'Référence du paiement',
          example: 'VIR-2026-001'
        }
      }
    },
    examples: {
      virement: {
        summary: 'Paiement par virement',
        value: {
          moyen: 'virement',
          montant: 1500.00,
          reference: 'VIR-2026-001'
        }
      },
      cheque: {
        summary: 'Paiement par chèque',
        value: {
          moyen: 'cheque',
          montant: 750.50,
          reference: 'CHQ-12345678'
        }
      },
      carte: {
        summary: 'Paiement par carte',
        value: {
          moyen: 'carte',
          montant: 299.99,
          reference: 'CB-2026-0103'
        }
      }
    }
  })
  @ApiResponse({ status: 201, description: 'Paiement ajouté' })
  @ApiResponse({ status: 404, description: 'Facture non trouvée' })
  async addPaiement(
    @Param('id') id: string,
    @Body() body: { moyen: 'cheque' | 'virement' | 'carte' | 'autre', montant: number, reference: string },
    @Req() req: Request & { user?: any }
  ) {
    const invoiceId = parseInt(id, 10);
    if (isNaN(invoiceId)) {
      throw new BadRequestException('Invalid invoice ID');
    }
    
    const user = req.user || this.extractUserFromToken(req);
    return this.service.addPaiement(invoiceId, body.moyen, body.montant, body.reference, user?.sub);
  }

  @Get(':id/paiements')
  @ApiOperation({ summary: 'Get all payments for an invoice' })
  @ApiResponse({ status: 200, description: 'List of payments' })
  async getPaiements(@Param('id') id: string) {
    const invoiceId = parseInt(id, 10);
    if (isNaN(invoiceId)) {
      throw new BadRequestException('Invalid invoice ID');
    }
    return this.service.getPaiements(invoiceId);
  }

  // ═══════════════════════════════════════════════════════════════
  // ENDPOINTS POUR CONDITIONS
  // ═══════════════════════════════════════════════════════════════

  @Post(':id/conditions')
  @HttpCode(201)
  @ApiOperation({ summary: 'Ajouter des conditions à une facture' })
  @ApiBody({
    description: 'Données des conditions',
    schema: {
      type: 'object',
      required: ['description'],
      properties: {
        description: { 
          type: 'string',
          description: 'Description des conditions de paiement ou de livraison',
          example: 'Paiement à 30 jours fin de mois'
        }
      }
    },
    examples: {
      paiement: {
        summary: 'Conditions de paiement',
        value: {
          description: 'Paiement à 30 jours fin de mois. Escompte de 2% pour paiement anticipé.'
        }
      },
      livraison: {
        summary: 'Conditions de livraison',
        value: {
          description: 'Livraison franco de port à partir de 500€ HT. Délai de livraison : 5-7 jours ouvrés.'
        }
      },
      penalites: {
        summary: 'Pénalités de retard',
        value: {
          description: 'En cas de retard de paiement, des pénalités de 3 fois le taux légal seront appliquées.'
        }
      }
    }
  })
  @ApiResponse({ status: 201, description: 'Conditions ajoutées' })
  async addConditions(
    @Param('id') id: string,
    @Body() body: { description: string }
  ) {
    const invoiceId = parseInt(id, 10);
    if (isNaN(invoiceId)) {
      throw new BadRequestException('Invalid invoice ID');
    }
    return this.service.addConditions(invoiceId, body.description);
  }

  @Get(':id/conditions')
  @ApiOperation({ summary: 'Get payment conditions for an invoice' })
  @ApiResponse({ status: 200, description: 'List of conditions' })
  async getConditions(@Param('id') id: string) {
    const invoiceId = parseInt(id, 10);
    if (isNaN(invoiceId)) {
      throw new BadRequestException('Invalid invoice ID');
    }
    return this.service.getConditions(invoiceId);
  }

  @Delete(':id/conditions/:conditionId')
  @ApiOperation({ summary: 'Supprimer une condition' })
  @ApiResponse({ status: 200, description: 'Condition supprimée' })
  @ApiResponse({ status: 404, description: 'Condition non trouvée' })
  async deleteCondition(
    @Param('id') id: string,
    @Param('conditionId', ParseIntPipe) conditionId: number
  ) {
    const invoiceId = parseInt(id, 10);
    if (isNaN(invoiceId)) {
      throw new BadRequestException('Invalid invoice ID');
    }
    await this.service.deleteCondition(conditionId);
    return { message: 'Condition supprimée avec succès' };
  }

}
