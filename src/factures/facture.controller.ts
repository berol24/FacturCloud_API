import { Controller, Post, Body, Get, Param, Req, BadRequestException, UseGuards, HttpCode, NotFoundException, Patch, Res, Delete, ParseIntPipe, UnauthorizedException } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiBody, ApiBearerAuth, ApiProduces } from '@nestjs/swagger';
import { FactureService } from './facture.service';
import { CreateFactureDto } from '../dto/create-facture.dto';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Facture } from '../entities/Facture';
import * as fs from 'fs';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const PDFDocument = require('pdfkit');
import { PDFDocument as PDFLib, AFRelationship, PDFArray, PDFName, PDFString } from 'pdf-lib';

@Controller('invoices')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class FactureController {
  constructor(
    private readonly service: FactureService
  ) {}
  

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
    const user = req.user;
    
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
    // Le guard JWT garantit que req.user existe
    const user = req.user;
    
    console.log('[GET /factures] Utilisateur décodé du token:', JSON.stringify({
      sub: user.sub,
      email: user.email,
      isSaasAdmin: user.isSaasAdmin, 
      clients: user.clients,
      type: user.type
    }, null, 2));
    
    // Si c'est un admin SaaS, retourner toutes les factures
    if (user.isSaasAdmin) {
      console.log('Admin SaaS: retour de toutes les factures');
      return this.service.findAll();
    }
    
    // Si c'est un user (non-admin), utiliser en priorité le client courant (header), sinon tous ses clients
    if (user.clients && Array.isArray(user.clients) && user.clients.length > 0) {
      const allClientIds = user.clients.map((c: any) => c.clientId || c.id).filter((id: any) => id !== undefined);
      console.log('User avec clients - IDs extraits:', allClientIds);

      // Tenter d'utiliser X-Current-Client-Id si présent et valide
      const headerValue = req.headers['x-current-client-id'];
      if (headerValue) {
        const headerClientId = parseInt(Array.isArray(headerValue) ? headerValue[0] : headerValue as string, 10);
        if (!isNaN(headerClientId) && allClientIds.includes(headerClientId)) {
          console.log('Utilisation du client courant depuis X-Current-Client-Id pour filtrer les factures:', headerClientId);
          return this.service.findByClientId(headerClientId);
        }
      }

      // Sinon, utiliser tous les clients de l'utilisateur (comportement précédent)
      if (allClientIds.length > 0) {
        console.log('Aucun client courant valide trouvé dans le header, utilisation de tous les clients:', allClientIds);
        return this.service.findByClientIds(allClientIds);
      }
    }
    
    // Si c'est un client (clientId dans le token), retourner uniquement ses factures
    const clientId = user.clientId || user.sub;
    if (clientId && typeof clientId === 'number') {
      console.log('Client direct avec ID:', clientId);
      return this.service.findByClientId(clientId);
    }
    
    // Par défaut, retourner un tableau vide si l'utilisateur n'a pas de clients associés
    console.log('⚠️ Utilisateur sans clients associés, retour tableau vide');
    return [];
  }

 
  @Get('logs/events')
  @ApiOperation({ summary: 'Obtenir le journal des événements' })
  @ApiResponse({ status: 200, description: 'Liste des événements' })
  async getEventLogs(
    @Req() req: Request & { user?: any }
  ) {
    // Le guard JWT garantit que req.user existe
    const user = req.user;
    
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
    // Le guard JWT garantit que req.user existe
    const user = req.user;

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
    // Le guard JWT garantit que req.user existe
    const user = req.user;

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

    // Le guard JWT garantit que req.user existe
    const user = req.user;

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

    // Le guard JWT garantit que req.user existe
    const user = req.user;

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

    // Le guard JWT garantit que req.user existe
    const user = req.user;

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

    // S'assurer que les factureArticles sont chargés avec la relation article
    // Toujours recharger pour s'assurer que la relation article est chargée
    if (!invoice.factureArticles || invoice.factureArticles.length === 0) {
      console.log('[PDF]  Aucun article trouvé pour la facture, rechargement...');
      invoice = await this.service.findOne(invoice.id);
    } else {
      // Vérifier si la relation article est chargée
      const hasArticleRelation = invoice.factureArticles.some(fa => fa.article !== undefined);
      if (!hasArticleRelation) {
        console.log('[PDF]  Relation article non chargée, rechargement...');
        invoice = await this.service.findOne(invoice.id);
      }
    }
    
    // Vérifier à nouveau que invoice n'est pas null après le rechargement
    if (!invoice) {
      throw new NotFoundException(`Invoice with ID or numero_facture "${id}" not found`);
    }
    
    // invoice est garanti non-null, créer une référence non-nullable
    const facture: Facture = invoice;
    
    console.log('[PDF]  Articles chargés:', facture.factureArticles?.length || 0);
    if (facture.factureArticles && facture.factureArticles.length > 0) {
      console.log('[PDF]  Détail du premier article:', {
        id: facture.factureArticles[0].id,
        description: facture.factureArticles[0].description,
        quantite: facture.factureArticles[0].quantite,
        prix_unitaire: facture.factureArticles[0].prix_unitaire,
        article: facture.factureArticles[0].article ? {
          id: facture.factureArticles[0].article.id,
          nom: facture.factureArticles[0].article.nom,
          unite: facture.factureArticles[0].article.unite
        } : null
      });
    }

    // Vérifier que la facture est publiée
    if (facture.etat !== 'publie') {
      throw new BadRequestException('Invoice must be published to download PDF. Current state: ' + facture.etat);
    }

    // Le guard JWT garantit que req.user existe
    const user = req.user;

    if (user && !user.isSaasAdmin) {
      if (user.clients && user.clients.length > 0) {
        const clientIds = user.clients.map((c: any) => c.clientId || c.id);
        if (!facture.client || !clientIds.includes(facture.client.id)) {
          throw new NotFoundException('Invoice not found or access denied');
        }
      }
    }

    // Charger les conditions de la facture depuis la base de données
    const conditions = await this.service.getConditions(facture.id);
    console.log('[PDF]  Conditions chargées:', conditions.length);

    // Générer le XML Factur-X
    const facturXml = this.generateFacturXXml(facture);

    // Générer le PDF en mémoire (pour pouvoir y ajouter le XML)
      const doc = new PDFDocument({ 
        size: 'A4', 
        margin: 40,
        info: {
          Title: `Facture ${facture.numero_facture || facture.id}`,
          Author: 'FacturCloud',
          Subject: 'Facture électronique - Format Factur-X',
          Keywords: 'facture, factur-x, invoice, xml',
          Creator: 'FacturCloud - Factur-X Generator',
          Producer: 'PDFKit'
        }
      });

    // PDF/A-3: éviter les polices standard (Helvetica) non embarquées.
    // On tente d'utiliser des polices système (dans le conteneur Linux) pour qu'elles soient embarquées.
    let regularFontName = 'Helvetica';
    let boldFontName = 'Helvetica-Bold';
    try {
      const candidates = [
        {
          regular: '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
          bold: '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
        },
        {
          regular: '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
          bold: '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
        },
      ];

      for (const c of candidates) {
        if (fs.existsSync(c.regular) && fs.existsSync(c.bold)) {
          doc.registerFont('MyInvoice-Regular', c.regular);
          doc.registerFont('MyInvoice-Bold', c.bold);
          regularFontName = 'MyInvoice-Regular';
          boldFontName = 'MyInvoice-Bold';
          break;
        }
      }

      const originalFont = doc.font.bind(doc);
      doc.font = (name: any, ...args: any[]) => {
        if (name === 'Helvetica') return originalFont(regularFontName, ...args);
        if (name === 'Helvetica-Bold') return originalFont(boldFontName, ...args);
        return originalFont(name, ...args);
      };

      // Définir une police par défaut dès le début
      doc.font(regularFontName);
    } catch {
      // Si les polices ne sont pas disponibles, on garde Helvetica (mais PDF/A pourra échouer)
    }

    // Empêcher la création automatique de nouvelles pages - TOUT DOIT TENIR SUR UNE SEULE PAGE
    const originalAddPage = doc.addPage.bind(doc);
    doc.addPage = function() {
      console.warn('[PDF] ⚠️ Tentative de création d\'une nouvelle page bloquée - tout doit tenir sur une seule page');
      return this; // Ne pas créer de nouvelle page, retourner this pour chaînage
    };

    // Collecter le PDF en mémoire
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    
    // Attendre la fin de la génération du PDF
    const pdfPromise = new Promise<Buffer>((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
    });

    // Utiliser les dimensions réelles de la page A4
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
    const accentBlue = '#2563EB'; // Bleu plus vif
    const accentBlueLight = '#3B82F6'; // Bleu clair

    // ===== EN-TÊTE COMPACT =====
    const headerY = margin;
    
    // ÉMETTEUR (gauche, haut) - Compact avec toutes les infos
    const emetteur = facture.client;
    const emetteurNom = emetteur?.raison_sociale || emetteur?.nom || 'ÉMETTEUR';
    
    doc.font('Helvetica-Bold').fontSize(11).fillColor(accentBlue);
    doc.text(emetteurNom.toUpperCase(), margin, headerY);
    
    doc.font('Helvetica').fontSize(8).fillColor(mediumGray);
    let emetteurY = headerY + 13;
    
    // Raison sociale si différente du nom
    if (emetteur?.raison_sociale && emetteur.raison_sociale !== emetteur?.nom) {
      doc.text(emetteur.raison_sociale, margin, emetteurY);
      emetteurY += 10;
    }
    
    // SIRET
    if (emetteur?.siret) {
      doc.text(`SIRET: ${emetteur.siret}`, margin, emetteurY);
      emetteurY += 10;
    }
    
    // Adresse
    if (emetteur?.adresse_ligne1) {
      doc.text(emetteur.adresse_ligne1, margin, emetteurY);
      emetteurY += 10;
    }
    const emetteurCity = [emetteur?.code_postal, emetteur?.ville].filter(Boolean).join(' ');
    if (emetteurCity) {
      doc.text(emetteurCity + (emetteur?.pays ? `, ${emetteur.pays}` : ', France'), margin, emetteurY);
      emetteurY += 10;
    }
    
    // Email
    if (emetteur?.email) {
      doc.text(emetteur.email, margin, emetteurY);
      emetteurY += 10;
    }

    // FACTURE (droite, haut) - Grand titre avec couleur bleue
    const factureTitleX = pageWidth / 2;
    const factureTitleY = headerY;
    doc.font('Helvetica-Bold').fontSize(28).fillColor(accentBlue);
    doc.text('FACTURE', factureTitleX, factureTitleY, { align: 'right', width: contentWidth / 2 });
    
    // Numéro, Date, Échéance (sous FACTURE) - Compact
    doc.font('Helvetica-Bold').fontSize(9).fillColor(black);
    const factureInfoY = factureTitleY + 25;
    doc.text(`FACTURE N°: ${facture.numero_facture || 'F-' + facture.id}`, factureTitleX, factureInfoY, { align: 'right', width: contentWidth / 2 });
    
    doc.font('Helvetica').fontSize(8).fillColor(mediumGray);
    doc.text(`DATE: ${this.formatDateFr(facture.date_emission || facture.created_at)}`, factureTitleX, factureInfoY + 12, { align: 'right', width: contentWidth / 2 });
    
    // Échéance de paiement
    const conditionPaiement = conditions.find(c => 
      c.description && (
        c.description.toLowerCase().includes('paiement') || 
        c.description.toLowerCase().includes('échéance') ||
        c.description.toLowerCase().includes('jours')
      )
    );
    const echeanceText = conditionPaiement 
      ? conditionPaiement.description 
      : (facture.moyen_paiement && !['cheque', 'virement', 'carte', 'autre'].includes(facture.moyen_paiement.toLowerCase())
          ? facture.moyen_paiement 
          : 'À RÉCEPTION');
    doc.text(`ÉCHÉANCE: ${echeanceText}`, factureTitleX, factureInfoY + 24, { align: 'right', width: contentWidth / 2 });

    // DESTINATAIRE (droite, sous les infos facture) - Compact
    const destinataire = facture.compte;
    const destNom = destinataire?.destinataire_facture || destinataire?.raison_sociale || 'DESTINATAIRE';
    const destinataireStartY = factureInfoY + 42;
    
    doc.font('Helvetica-Bold').fontSize(9).fillColor(accentBlue);
    doc.text('DESTINATAIRE', factureTitleX, destinataireStartY, { align: 'right', width: contentWidth / 2 });
    
    doc.font('Helvetica-Bold').fontSize(10).fillColor(black);
    doc.text(destNom.toUpperCase(), factureTitleX, destinataireStartY + 12, { align: 'right', width: contentWidth / 2 });
    
    doc.font('Helvetica').fontSize(8).fillColor(mediumGray);
    let destY = destinataireStartY + 24;
    if (destinataire?.adresse_ligne1) {
      doc.text(destinataire.adresse_ligne1, factureTitleX, destY, { align: 'right', width: contentWidth / 2 });
      destY += 10;
    }
    const destCity = [destinataire?.code_postal, destinataire?.ville].filter(Boolean).join(' ');
    if (destCity) {
      doc.text(destCity + (destinataire?.pays ? `, ${destinataire.pays}` : ', France'), factureTitleX, destY, { align: 'right', width: contentWidth / 2 });
      destY += 10;
    }
    
    // SIRET destinataire
    if (destinataire?.siret) {
      doc.font('Helvetica').fontSize(8).fillColor(lightGray);
      doc.text(`SIRET: ${destinataire.siret}`, factureTitleX, destY, { align: 'right', width: contentWidth / 2 });
    }

    // ===== LIGNE DE SÉPARATION =====
    const separatorY = Math.max(emetteurY, destY) + 15;
    doc.moveTo(margin, separatorY).lineTo(pageWidth - margin, separatorY).strokeColor(accentBlueLight).lineWidth(1).stroke();

    // ===== TABLEAU DES ARTICLES - COMPACT =====
    const tableStartY = separatorY + 15;
    
    // Colonnes optimisées avec plus d'espace entre prix unitaire et total HT
    const colLibelle = margin;
    const colLibelleWidth = 190; // Largeur réduite pour la description
    const colQte = colLibelle + colLibelleWidth + 12;
    const colQteWidth = 45;
    const colPrixHT = colQte + colQteWidth + 18; // Plus d'espace avant prix unitaire
    const colPrixHTWidth = 85;
    const colTotalHT = colPrixHT + colPrixHTWidth + 22; // Encore plus d'espace avant total HT
    const colTotalHTWidth = 95;

    // En-tête du tableau avec couleur bleue
    doc.font('Helvetica-Bold').fontSize(8).fillColor(accentBlue);
    doc.text('DESCRIPTION:', colLibelle, tableStartY);
    doc.text('QUANTITÉ:', colQte, tableStartY);
    doc.text('PRIX UNITAIRE HT:', colPrixHT, tableStartY);
    doc.text('TOTAL HT:', colTotalHT, tableStartY, { width: colTotalHTWidth, align: 'right' });

    // Ligne sous l'en-tête avec couleur bleue
    doc.moveTo(margin, tableStartY + 10).lineTo(pageWidth - margin, tableStartY + 10).strokeColor(accentBlue).lineWidth(1.5).stroke();

    // Lignes d'articles - Hauteur très réduite pour tenir sur une page
    let currentY = tableStartY + 18;
    const articles = facture.factureArticles || [];
    const lineHeight = 16; // Hauteur encore plus réduite

    console.log('[PDF] 🔍 Génération du tableau avec', articles.length, 'articles');

    // Fonction pour dessiner le pied de page
    const drawFooter = () => {
      try {
        const footerY = doc.page.height - 40;
        const currentPageWidth = doc.page.width;
        
        // Ligne de séparation fine
        doc.moveTo(margin, footerY - 10).lineTo(currentPageWidth - margin, footerY - 10).strokeColor('#e0e0e0').lineWidth(0.5).stroke();

        // Infos émetteur (gauche)
        doc.font('Helvetica-Bold').fontSize(7).fillColor(darkGray);
        doc.text(emetteurNom.toUpperCase(), margin, footerY);
        doc.font('Helvetica').fontSize(6).fillColor(lightGray);
        
        const emetteurInfo: string[] = [];
        if (emetteur?.siret) emetteurInfo.push(`SIRET : ${emetteur.siret}`);
        if (emetteur?.email) emetteurInfo.push(emetteur.email);
        if (emetteurInfo.length > 0) {
          doc.text(emetteurInfo.join(' | '), margin, footerY + 10, { width: 250 });
        }

        // Badge Factur-X (droite)
        doc.font('Helvetica').fontSize(6).fillColor(accentBlue);
        doc.text('Format Factur-X (PDF + XML intégré)', currentPageWidth - margin - 200, footerY, { align: 'right', width: 200 });
        
        // Numéro de facture (droite, sous le badge)
        doc.font('Helvetica').fontSize(6).fillColor(lightGray);
        doc.text(`Facture ${facture.numero_facture || facture.id}`, currentPageWidth - margin - 200, footerY + 10, { align: 'right', width: 200 });
      } catch (error) {
        console.error('[PDF] Erreur lors du dessin du footer:', error);
      }
    };


    if (articles.length === 0) {
      // Message si aucun article
      doc.font('Helvetica').fontSize(10).fillColor(mediumGray);
      doc.text('Aucun article dans cette facture', colLibelle, currentY);
      currentY += lineHeight;
    } else {
      for (const article of articles) {
        const desc = String(article.description || article.article?.nom || 'Article');
        const qty = Number(article.quantite) || 1;
        const price = Number(article.prix_unitaire) || 0;
        const tva = Number(article.tva) || 20;
        const totalHT = qty * price;

        console.log('[PDF] 📝 Article:', { desc, qty, price, tva, totalHT });

        // NE PAS CRÉER DE NOUVELLE PAGE - Tout doit tenir sur une seule page
        // Si on dépasse, on réduit la taille de police ou on compacte

        // Vérifier qu'on ne dépasse pas la hauteur de page (garder 200px pour totaux et footer)
        if (currentY > pageHeight - 200) {
          // Si on dépasse, réduire encore plus la taille de police
          console.warn('[PDF] ⚠️ Contenu trop long, réduction de la taille de police');
        }

        // Description
        doc.font('Helvetica-Bold').fontSize(8).fillColor(black);
        doc.text(desc, colLibelle, currentY, { width: colLibelleWidth });

        // Quantité
        doc.font('Helvetica').fontSize(8).fillColor(darkGray);
        doc.text(qty.toString(), colQte, currentY, { width: colQteWidth });

        // Prix unitaire HT - bien espacé
        doc.font('Helvetica').fontSize(8).fillColor(darkGray);
        const priceText = this.formatEuro(price);
        doc.text(priceText, colPrixHT, currentY, { width: colPrixHTWidth, align: 'right' });

        // Total HT - bien espacé du prix unitaire
        doc.font('Helvetica-Bold').fontSize(8).fillColor(black);
        const totalHTText = this.formatEuro(totalHT);
        doc.text(totalHTText, colTotalHT, currentY, { width: colTotalHTWidth, align: 'right' });

        // Ligne de séparation légère - seulement entre les articles, pas après le dernier
        currentY += lineHeight;
        // Ne pas dessiner de ligne après le dernier article
        if (currentY < pageHeight - 200 && article !== articles[articles.length - 1]) {
          doc.moveTo(margin, currentY - 2).lineTo(pageWidth - margin, currentY - 2).strokeColor('#E0E0E0').lineWidth(0.3).stroke();
        }
      }
    }

    // ===== SECTION TOTAUX - COMPACT =====
    // Totaux alignés à droite, bien espacés - S'assurer qu'on reste sur la page
    let totalsStartY = Math.min(currentY + 15, pageHeight - 180);
    const totalsX = pageWidth - margin - 200;
    const totalsWidth = 200;
    
    // Total HT avec couleur bleue
    doc.font('Helvetica-Bold').fontSize(10).fillColor(accentBlue);
    doc.text('TOTAL HT:', totalsX, totalsStartY, { width: 100 });
    const totalHT = Number(facture.total_ht) || 0;
    const totalHTText = this.formatEuro(totalHT);
    console.log('[PDF] 💰 Total HT:', totalHT, '→', totalHTText);
    doc.font('Helvetica-Bold').fontSize(10).fillColor(black);
    doc.text(totalHTText, totalsX + 100, totalsStartY, { width: 100, align: 'right' });

    // TVA
    doc.font('Helvetica-Bold').fontSize(10).fillColor(accentBlue);
    doc.text('TVA:', totalsX, totalsStartY + 15, { width: 100 });
    const totalTVA = Number(facture.total_tva) || 0;
    const totalTVAText = this.formatEuro(totalTVA);
    console.log('[PDF] 💰 TVA:', totalTVA, '→', totalTVAText);
    doc.font('Helvetica-Bold').fontSize(10).fillColor(black);
    doc.text(totalTVAText, totalsX + 100, totalsStartY + 15, { width: 100, align: 'right' });

    // Ligne avant Total TTC avec couleur bleue - dessinée AVANT le texte pour être en dessous
    const lineBeforeTTCY = totalsStartY + 28; // Ligne à 28px du début des totaux
    doc.moveTo(totalsX, lineBeforeTTCY)
      .lineTo(totalsX + totalsWidth, lineBeforeTTCY)
      .strokeColor(accentBlue)
      .lineWidth(1.5)
      .stroke();

    // Total TTC avec couleur bleue et taille plus grande - dessiné APRÈS la ligne pour être au-dessus
    doc.font('Helvetica-Bold').fontSize(13).fillColor(accentBlue);
    doc.text('TOTAL TTC:', totalsX, totalsStartY + 35, { width: 100 }); // 35px pour être bien au-dessus de la ligne
    const totalTTC = Number(facture.total_ttc) || 0;
    const totalTTCText = this.formatEuro(totalTTC);
    console.log('[PDF] 💰 Total TTC:', totalTTC, '→', totalTTCText);
    doc.font('Helvetica-Bold').fontSize(13).fillColor(black);
    doc.text(totalTTCText, totalsX + 100, totalsStartY + 35, { width: 100, align: 'right' });

    // ===== SECTION BAS DE PAGE - COMPACT =====
    // S'assurer qu'on reste sur la page
    const bottomSectionY = Math.min(totalsStartY + 50, pageHeight - 120);
    
    // Ligne de séparation avant les sections du bas avec couleur bleue
    doc.moveTo(margin, bottomSectionY).lineTo(pageWidth - margin, bottomSectionY).strokeColor(accentBlueLight).lineWidth(1).stroke();

    // RÈGLEMENT (gauche) - Compact
    const paymentSectionY = bottomSectionY + 12;
    doc.font('Helvetica-Bold').fontSize(8).fillColor(accentBlue);
    doc.text('RÈGLEMENT', margin, paymentSectionY);
    
    doc.font('Helvetica').fontSize(7).fillColor(darkGray);
    let paymentY = paymentSectionY + 11;
    
    if (emetteur?.iban || emetteur?.bic) {
      doc.text('Par virement bancaire:', margin, paymentY);
      paymentY += 9;
      if (emetteur?.iban) {
        doc.text(`IBAN: ${emetteur.iban}`, margin, paymentY, { width: 220 });
        paymentY += 9;
      }
      if (emetteur?.bic) {
        doc.text(`BIC: ${emetteur.bic}`, margin, paymentY);
        paymentY += 9;
      }
    } else {
      const moyenPaiementText = facture.moyen_paiement 
        ? this.formatMoyenPaiement(facture.moyen_paiement)
        : 'Non spécifié';
      doc.text(`Mode de paiement: ${moyenPaiementText}`, margin, paymentY, { width: 220 });
      paymentY += 9;
    }

    // TERMES & CONDITIONS (droite) - Compact, limité à quelques lignes
    const termsX = pageWidth / 2 + 15;
    doc.font('Helvetica-Bold').fontSize(8).fillColor(accentBlue);
    doc.text('TERMES & CONDITIONS', termsX, paymentSectionY);
    
    doc.font('Helvetica').fontSize(6).fillColor(lightGray);
    let termsYCurrent = paymentSectionY + 11;
    
    // Afficher seulement la première condition pour économiser l'espace
    if (conditions && conditions.length > 0 && conditions[0].description) {
      const maxWidth = (pageWidth - margin) - termsX;
      const firstCondition = conditions[0].description;
      // Limiter à 3 lignes maximum
      const lines = this.wrapText(firstCondition, maxWidth, 6).slice(0, 3);
      for (const line of lines) {
        if (termsYCurrent > doc.page.height - 50) break; // Ne pas dépasser
        doc.text(line, termsX, termsYCurrent, { width: maxWidth });
        termsYCurrent += 8;
      }
    } else {
      doc.text('Aucune condition spécifique.', termsX, termsYCurrent, { width: (pageWidth - margin) - termsX });
    }

    // Dessiner le pied de page compact sur la page
    const footerY = doc.page.height - 30;
    const currentPageWidth = doc.page.width;
    
    // Ligne de séparation fine avec couleur bleue
    doc.moveTo(margin, footerY - 8).lineTo(currentPageWidth - margin, footerY - 8).strokeColor(accentBlueLight).lineWidth(0.5).stroke();

    // Infos émetteur (gauche) - Compact
    doc.font('Helvetica-Bold').fontSize(6).fillColor(darkGray);
    doc.text(emetteurNom.toUpperCase(), margin, footerY);
    doc.font('Helvetica').fontSize(5).fillColor(lightGray);
    
    const emetteurInfo: string[] = [];
    if (emetteur?.siret) emetteurInfo.push(`SIRET : ${emetteur.siret}`);
    if (emetteur?.email) emetteurInfo.push(emetteur.email);
    if (emetteurInfo.length > 0) {
      doc.text(emetteurInfo.join(' | '), margin, footerY + 8, { width: 250 });
    }

    // Badge Factur-X (droite) avec couleur bleue
    doc.font('Helvetica-Bold').fontSize(6).fillColor(accentBlue);
    doc.text('Format Factur-X (PDF + XML intégré)', currentPageWidth - margin - 200, footerY, { align: 'right', width: 200 });
    
    // Numéro de facture (droite, sous le badge)
    doc.font('Helvetica').fontSize(5).fillColor(lightGray);
    doc.text(`Facture ${facture.numero_facture || facture.id}`, currentPageWidth - margin - 200, footerY + 8, { align: 'right', width: 200 });

    // Finaliser le document PDFKit
    doc.end();

    // Attendre que le PDF soit généré
    let visualPdfBuffer = await pdfPromise;

    // PDF/A-3: ajouter un OutputIntent sRGB (profil ICC) pour autoriser DeviceRGB.
    // On modifie le PDF AVANT l'envoi au microservice, pour éviter de perdre l'attachement Factur-X ensuite.
    try {
      visualPdfBuffer = await this.addSrgbOutputIntentIfMissing(visualPdfBuffer);
    } catch (error) {
      console.warn('[PDF/A] Erreur lors de l\'ajout de l\'OutputIntent, continuation sans:', error.message);
      // Continuer sans OutputIntent - le microservice Factur-X pourra toujours fonctionner
    }

    // ================== Intégration avec le microservice Factur-X ==================
    // Le microservice reçoit le PDF visuel + le XML et renvoie un PDF Factur-X conforme.
    let finalPdfBytes: Uint8Array | Buffer = visualPdfBuffer;
    const facturxUrl = process.env.FACTURX_SERVICE_URL;

    console.log('[FacturX] 🔍 FACTURX_SERVICE_URL:', facturxUrl || 'NON DÉFINI');

    if (facturxUrl) {
      try {
        const payload = {
          pdfBase64: visualPdfBuffer.toString('base64'),
          xml: facturXml,
          filename: `facture-${facture.numero_facture || facture.id}.pdf`,
        };

        // Log du XML pour debug
        console.log('[FacturX] 📄 XML généré (premiers 500 caractères):', facturXml.substring(0, 500));
        console.log('[FacturX] 📏 Taille du XML:', facturXml.length, 'caractères');
        console.log('[FacturX] 📦 Taille du PDF:', visualPdfBuffer.length, 'bytes');

        // Utiliser fetch global si disponible (Node >= 18)
        const anyGlobal: any = globalThis as any;
        const fetchFn: any = anyGlobal.fetch;

        if (!fetchFn) {
          console.warn('[FacturX] ⚠️ fetch non disponible, envoi du PDF sans enveloppe Factur-X');
        } else {
          // Si le backend tourne dans Docker et le service Factur-X sur l'hôte Windows,
          // utiliser host.docker.internal au lieu de localhost
          let serviceUrl = facturxUrl.replace(/\/$/, '');
          
          const isRunningInDocker = (() => {
            try {
              if (fs.existsSync('/.dockerenv')) {
                console.log('[FacturX] 🔍 Docker détecté via /.dockerenv');
                return true;
              }
            } catch {
              // ignore
            }
            try {
              if (fs.existsSync('/proc/1/cgroup')) {
                const cgroup = fs.readFileSync('/proc/1/cgroup', 'utf8');
                if (/docker|containerd|kubepods/i.test(cgroup)) {
                  console.log('[FacturX] 🔍 Docker détecté via /proc/1/cgroup');
                  return true;
                }
              }
            } catch {
              // ignore
            }
            // Vérifier aussi le chemin de travail (si /home/dev/ alors probablement Docker)
            const cwd = process.cwd();
            if (cwd.includes('/home/dev/') || cwd.includes('/home/')) {
              console.log('[FacturX] 🔍 Docker probablement détecté via process.cwd():', cwd);
              return true;
            }
            console.log('[FacturX] 🔍 Pas de Docker détecté (cwd:', cwd, '), utilisation de localhost');
            return false;
          })();

          // Remplacer localhost/127.0.0.1 par host.docker.internal uniquement
          // quand l'API est dans un conteneur (sinon localhost est correct).
          if (serviceUrl.includes('localhost') || serviceUrl.includes('127.0.0.1')) {
            if (isRunningInDocker) {
              const oldUrl = serviceUrl;
              serviceUrl = serviceUrl.replace(/localhost/g, 'host.docker.internal');
              serviceUrl = serviceUrl.replace(/127\.0\.0\.1/g, 'host.docker.internal');
              console.log('[FacturX] 🔄 Détection Docker: URL changée de', oldUrl, 'vers', serviceUrl);
            } else {
              console.log('[FacturX] 🔄 Pas de Docker, utilisation de localhost:', serviceUrl);
            }
          }
          
          serviceUrl = `${serviceUrl}/generate`;
          console.log('[FacturX] 🔗 Tentative de connexion à:', serviceUrl);
          
          // Essayer de se connecter au service Factur-X
          let response: any = null;
          let lastError: any = null;
          
          // Si on est dans Docker et que la première tentative échoue, essayer avec l'IP de l'hôte Windows
          const urlsToTry = [serviceUrl];
          if (isRunningInDocker && serviceUrl.includes('host.docker.internal')) {
            // Sur Windows Docker Desktop, essayer aussi avec l'IP de la gateway Docker
            const gatewayIp = process.env.DOCKER_HOST_IP || '172.17.0.1';
            const altUrl = serviceUrl.replace('host.docker.internal', gatewayIp);
            urlsToTry.push(altUrl);
            console.log('[FacturX] 🔄 Tentative alternative avec IP gateway:', altUrl);
          }
          
          for (const url of urlsToTry) {
            try {
              console.log('[FacturX] 🔗 Tentative de connexion à:', url);
              
              // Créer un AbortController pour le timeout (compatible avec toutes les versions de Node.js)
              const controller = new AbortController();
              const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 secondes
              
              try {
                response = await fetchFn(url, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify(payload),
                  signal: controller.signal,
                });
              } finally {
                clearTimeout(timeoutId);
              }

              if (response && response.status) {
                console.log('[FacturX] 📡 Réponse reçue, status:', response.status);

                if (response.ok) {
                  break; // Succès, sortir de la boucle
                } else {
                  const errorText = await response.text();
                  console.error('[FacturX] ⚠️ Le microservice a renvoyé une erreur', response.status, errorText);
                  lastError = new Error(`Service returned ${response.status}: ${errorText}`);
                }
              }
            } catch (err: any) {
              console.warn('[FacturX] ⚠️ Échec de connexion à', url, ':', err.message);
              lastError = err;
              response = null;
              // Continuer avec l'URL suivante si disponible
              if (urlsToTry.indexOf(url) < urlsToTry.length - 1) {
                console.log('[FacturX] 🔄 Tentative avec l\'URL suivante...');
                continue;
              }
            }
          }

          if (response && response.ok) {
            const data = await response.json();
            if (data && typeof data.pdfBase64 === 'string') {
              finalPdfBytes = Buffer.from(data.pdfBase64, 'base64');
              console.log('[FacturX] ✅ PDF Factur-X généré via microservice, taille:', finalPdfBytes.length, 'bytes');
              console.log('[FacturX] 📎 Le XML Factur-X est maintenant intégré dans le PDF en pièce jointe');
            } else {
              console.error('[FacturX] ⚠️ Réponse invalide du microservice, champ pdfBase64 manquant');
              console.error('[FacturX] 📋 Réponse reçue:', JSON.stringify(data).substring(0, 200));
              throw new Error('Réponse invalide du microservice Factur-X');
            }
          } else {
            throw lastError || new Error('Impossible de se connecter au service Factur-X');
          }
        }
      } catch (error: any) {
        console.error('[FacturX] ⚠️ Erreur lors de l\'appel au microservice Factur-X:', error.message);
        if (error.code) {
          console.error('[FacturX] 📋 Code d\'erreur:', error.code);
        }
        if (error.syscall) {
          console.error('[FacturX] 📋 Syscall:', error.syscall);
        }
        if (error.address) {
          console.error('[FacturX] 📋 Adresse:', error.address);
        }
        if (error.port) {
          console.error('[FacturX] 📋 Port:', error.port);
        }
        console.warn('[FacturX] ⚠️ Fallback sur le PDF visuel sans enveloppe Factur-X');
        console.warn('[FacturX] 💡 Le PDF sera téléchargé sans le XML intégré. Vérifiez que le service Factur-X est accessible.');
      }
    } else {
      console.warn('[FacturX] ⚠️ FACTURX_SERVICE_URL non défini, envoi du PDF visuel sans enveloppe Factur-X');
      console.warn(
        "[FacturX] 💡 Pour activer Factur-X, configurez FACTURX_SERVICE_URL. " +
          "Si l'API tourne en Docker et le service Python sur l'hôte Windows: FACTURX_SERVICE_URL=http://host.docker.internal:8000. " +
          "Si les deux tournent via docker-compose sur le même réseau: FACTURX_SERVICE_URL=http://facturx-service:8000",
      );
    }

    // Enregistrer le PDF dans la table PDF
    try {
      await this.service.savePDF(facture.id, Buffer.from(finalPdfBytes), 1);
    } catch (error) {
      console.error('[PDF] ⚠️ Erreur lors de l\'enregistrement du PDF dans la table:', error);
      // Ne pas bloquer l'envoi du PDF si l'enregistrement échoue
    }

    // Envoyer la réponse
    const filename = `facture-${facture.numero_facture || facture.id}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    const bufferToSend = Buffer.from(finalPdfBytes);
    res.setHeader('Content-Length', bufferToSend.length);
    res.send(bufferToSend);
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

    // À ce point, invoice est garanti non-null
    const facture: Facture = invoice;

    // Générer le XML Factur-X
    const xml = this.generateFacturXXml(facture);

    const filename = `factur-x-${invoice.numero_facture || invoice.id}.xml`;
    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(xml);
  }

  /**
   * Génère le XML Factur-X conforme au standard EN 16931 profil BASIC
   * Basé sur le modèle fourni par le professeur
   * client = vendeur (SellerTradeParty)
   * compte = acheteur (BuyerTradeParty)
   */
  private generateFacturXXml(invoice: Facture): string {
    const vendeur = invoice.client;
    const acheteur = invoice.compte;
    const articles = invoice.factureArticles || [];
    
    const issueDate = this.formatDateXml(invoice.date_emission || invoice.created_at);
    const dueDate = this.formatDateXml(invoice.date_emission || invoice.created_at);
    
    const totalHT = Number(invoice.total_ht) || 0;
    const totalTVA = Number(invoice.total_tva) || 0;
    const totalTTC = Number(invoice.total_ttc) || 0;

    // Générer les lignes d'articles
    const lignesXml = articles.map((article, index) => {
      const qty = Number(article.quantite) || 1;
      const price = Number(article.prix_unitaire) || 0;
      const tva = Number(article.tva) || 20;
      const lineTotal = qty * price;

      return `
    <ram:IncludedSupplyChainTradeLineItem>
      <ram:AssociatedDocumentLineDocument>
        <ram:LineID>LI-${String(index).padStart(4, '0')}</ram:LineID>
      </ram:AssociatedDocumentLineDocument>
      <ram:SpecifiedTradeProduct>
        <ram:Name>${this.escapeXml(article.description || article.article?.nom || 'Article')}</ram:Name>
      </ram:SpecifiedTradeProduct>
      <ram:SpecifiedLineTradeAgreement>
        <ram:NetPriceProductTradePrice>
          <ram:ChargeAmount currencyID="EUR">${price.toFixed(2)}</ram:ChargeAmount>
          <ram:BasisQuantity unitCode="C62">${qty}</ram:BasisQuantity>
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
          <ram:LineTotalAmount currencyID="EUR">${lineTotal.toFixed(2)}</ram:LineTotalAmount>
        </ram:SpecifiedTradeSettlementLineMonetarySummation>
      </ram:SpecifiedLineTradeSettlement>
    </ram:IncludedSupplyChainTradeLineItem>`;
    }).join('');

    // Construire l'adresse du vendeur (client)
    let sellerAddressXml = '<ram:PostalTradeAddress>';
    if (vendeur?.code_postal) {
      sellerAddressXml += `<ram:PostcodeCode>${vendeur.code_postal}</ram:PostcodeCode>`;
    }
    if (vendeur?.adresse_ligne1) {
      sellerAddressXml += `<ram:LineOne>${this.escapeXml(vendeur.adresse_ligne1)}</ram:LineOne>`;
    }
    if (vendeur?.adresse_ligne2) {
      sellerAddressXml += `<ram:LineTwo>${this.escapeXml(vendeur.adresse_ligne2)}</ram:LineTwo>`;
    }
    if (vendeur?.ville) {
      sellerAddressXml += `<ram:CityName>${this.escapeXml(vendeur.ville)}</ram:CityName>`;
    }
    sellerAddressXml += '<ram:CountryID>FR</ram:CountryID>';
    sellerAddressXml += '</ram:PostalTradeAddress>';

    // Construire l'adresse de l'acheteur (compte)
    let buyerAddressXml = '<ram:PostalTradeAddress>';
    if (acheteur?.code_postal) {
      buyerAddressXml += `<ram:PostcodeCode>${acheteur.code_postal}</ram:PostcodeCode>`;
    }
    if (acheteur?.adresse_ligne1) {
      buyerAddressXml += `<ram:LineOne>${this.escapeXml(acheteur.adresse_ligne1)}</ram:LineOne>`;
    }
    if (acheteur?.adresse_ligne2) {
      buyerAddressXml += `<ram:LineTwo>${this.escapeXml(acheteur.adresse_ligne2)}</ram:LineTwo>`;
    }
    if (acheteur?.ville) {
      buyerAddressXml += `<ram:CityName>${this.escapeXml(acheteur.ville)}</ram:CityName>`;
    }
    buyerAddressXml += '<ram:CountryID>FR</ram:CountryID>';
    buyerAddressXml += '</ram:PostalTradeAddress>';

    // IBAN pour les moyens de paiement (du vendeur = client)
    const ibanXml = '';

    // Notes de la facture
    const notesXml = '';

    const sellerVatNumber = this.computeFrenchVatFromSiret(vendeur?.siret);
    const sellerVatXml = sellerVatNumber ? `
        <ram:SpecifiedTaxRegistration>
          <ram:ID schemeID="VA">${sellerVatNumber}</ram:ID>
        </ram:SpecifiedTaxRegistration>` : '';

    // XSD: ApplicableHeaderTradeDelivery est attendu entre Agreement et Settlement.
    // Schematron PEPPOL: éviter un élément vide → on met une date de livraison (au minimum).
    const deliveryXml = `
    <ram:ApplicableHeaderTradeDelivery>
      <ram:ActualDeliverySupplyChainEvent>
        <ram:OccurrenceDateTime>
          <udt:DateTimeString format="102">${issueDate}</udt:DateTimeString>
        </ram:OccurrenceDateTime>
      </ram:ActualDeliverySupplyChainEvent>
    </ram:ApplicableHeaderTradeDelivery>`;

    return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter>
      <ram:ID>urn:cen.eu:en16931:2017#compliant#urn:factur-x.eu:1p0:basic</ram:ID>
    </ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>${this.escapeXml(invoice.numero_facture || 'F-' + invoice.id)}</ram:ID>
    <ram:TypeCode>380</ram:TypeCode>
    <ram:IssueDateTime>
      <udt:DateTimeString format="102">${issueDate}</udt:DateTimeString>
    </ram:IssueDateTime>${notesXml}
  </rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>${lignesXml}
    <ram:ApplicableHeaderTradeAgreement>
      <ram:SellerTradeParty>${vendeur?.siret ? `
        <ram:ID schemeID="0002">${vendeur.siret}</ram:ID>
        <ram:GlobalID schemeID="0002">${vendeur.siret}</ram:GlobalID>` : ''}
        <ram:Name>${this.escapeXml(vendeur?.raison_sociale || vendeur?.nom || 'Vendeur')}</ram:Name>${vendeur?.siret ? `
        <ram:SpecifiedLegalOrganization>
          <ram:ID schemeID="0002">${vendeur.siret}</ram:ID>
        </ram:SpecifiedLegalOrganization>` : ''}
        ${sellerAddressXml}${sellerVatXml}
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>${acheteur?.siret ? `
        <ram:ID schemeID="0002">${acheteur.siret}</ram:ID>` : ''}
        <ram:Name>${this.escapeXml(acheteur?.raison_sociale || acheteur?.destinataire_facture || 'Client')}</ram:Name>${acheteur?.siret ? `
        <ram:SpecifiedLegalOrganization>
          <ram:ID schemeID="0002">${acheteur.siret}</ram:ID>
        </ram:SpecifiedLegalOrganization>` : ''}
        ${buyerAddressXml}
      </ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    ${deliveryXml}
    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>${ibanXml}
      <ram:ApplicableTradeTax>
        <ram:CalculatedAmount currencyID="EUR">${totalTVA.toFixed(2)}</ram:CalculatedAmount>
        <ram:TypeCode>VAT</ram:TypeCode>
        <ram:BasisAmount currencyID="EUR">${totalHT.toFixed(2)}</ram:BasisAmount>
        <ram:CategoryCode>S</ram:CategoryCode>
        <ram:DueDateTypeCode>72</ram:DueDateTypeCode>
        <ram:RateApplicablePercent>20.00</ram:RateApplicablePercent>
      </ram:ApplicableTradeTax>
      <ram:SpecifiedTradePaymentTerms>
        <ram:Description>${invoice.moyen_paiement ? this.escapeXml(invoice.moyen_paiement) : ''}</ram:Description>
        <ram:DueDateDateTime>
          <udt:DateTimeString format="102">${dueDate}</udt:DateTimeString>
        </ram:DueDateDateTime>
      </ram:SpecifiedTradePaymentTerms>
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount currencyID="EUR">${totalHT.toFixed(2)}</ram:LineTotalAmount>
        <ram:AllowanceTotalAmount currencyID="EUR">0.00</ram:AllowanceTotalAmount>
        <ram:TaxBasisTotalAmount currencyID="EUR">${totalHT.toFixed(2)}</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="EUR">${totalTVA.toFixed(2)}</ram:TaxTotalAmount>
        <ram:GrandTotalAmount currencyID="EUR">${totalTTC.toFixed(2)}</ram:GrandTotalAmount>
        <ram:DuePayableAmount currencyID="EUR">${totalTTC.toFixed(2)}</ram:DuePayableAmount>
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

  private findSrgbIccProfilePath(): string | null {
    const candidates = [
      '/usr/share/color/icc/sRGB.icc',
      '/usr/share/color/icc/colord/sRGB.icc',
      '/usr/share/color/icc/ghostscript/srgb.icc',
      '/usr/share/color/icc/ghostscript/sRGB.icc',
      '/usr/share/color/icc/srgb.icc',
    ];

    for (const p of candidates) {
      try {
        if (fs.existsSync(p)) return p;
      } catch {
        // ignore
      }
    }
    return null;
  }

  private async addSrgbOutputIntentIfMissing(pdfBytes: Buffer): Promise<Buffer> {
    try {
      const pdfDoc = await PDFLib.load(pdfBytes);
      const ctx: any = (pdfDoc as any).context;

      // Vérifier si OutputIntents existe déjà.
      // IMPORTANT: éviter `lookup(..., PDFArray)` ici, car pdf-lib jette si la clé est absente.
      const catalog: any = (pdfDoc as any).catalog;
      try {
        const existingOutputIntents = catalog?.get?.(PDFName.of('OutputIntents'));
        if (existingOutputIntents) {
          console.log('[PDF/A] OutputIntents déjà présent, OutputIntent sRGB non ajouté');
          return pdfBytes;
        }
      } catch (getError) {
        // Si get() échoue, OutputIntents n'existe pas, on continue pour l'ajouter
        console.log('[PDF/A] OutputIntents non trouvé, ajout d\'un nouveau OutputIntent');
      }

      const iccPath = this.findSrgbIccProfilePath();
      if (!iccPath) {
        console.warn('[PDF/A] ⚠️ Profil ICC sRGB introuvable dans le conteneur, OutputIntent non ajouté');
        return pdfBytes;
      }

      const iccBytes = fs.readFileSync(iccPath);
      // N=3 pour RGB
      const iccStream = ctx.flateStream(iccBytes, { N: 3 });
      const iccRef = ctx.register(iccStream);

      const outputIntentDict = ctx.obj({
        Type: PDFName.of('OutputIntent'),
        S: PDFName.of('GTS_PDFA3'),
        OutputConditionIdentifier: PDFString.of('sRGB IEC61966-2.1'),
        Info: PDFString.of('sRGB IEC61966-2.1'),
        DestOutputProfile: iccRef,
      });
      const oiRef = ctx.register(outputIntentDict);

      const arr = ctx.obj([oiRef]);
      (pdfDoc as any).catalog.set(PDFName.of('OutputIntents'), arr);

      const out = await pdfDoc.save();
      return Buffer.from(out);
    } catch (e) {
      console.warn('[PDF/A]  Impossible d\'ajouter OutputIntent sRGB:', e);
      return pdfBytes;
    }
  }

  private computeFrenchVatFromSiret(siret: string | null | undefined): string | null {
    if (!siret) return null;
    const digits = String(siret).replace(/\D/g, '');
    if (digits.length < 9) return null;

    const siren = digits.slice(0, 9);
    const sirenNumber = Number(siren);
    if (!Number.isFinite(sirenNumber)) return null;

    // Numéro de TVA FR: FR + clé (2 chiffres) + SIREN
    // clé = (12 + 3*(SIREN mod 97)) mod 97
    const key = (12 + 3 * (sirenNumber % 97)) % 97;
    const keyStr = String(key).padStart(2, '0');
    return `FR${keyStr}${siren}`;
  }

  private formatEuro(amount: number): string {
    if (!amount || isNaN(amount)) return '0,00 €';
    const num = Number(amount);
    // Formater manuellement pour éviter les problèmes
    const fixed = Math.abs(num).toFixed(2);
    const parts = fixed.split('.');
    let integerPart = parts[0];
    const decimalPart = parts[1];
    
    // Ajouter des espaces comme séparateurs de milliers
    integerPart = integerPart.replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1 ');
    
    // Ajouter le signe négatif si nécessaire
    const sign = num < 0 ? '-' : '';
    
    return sign + integerPart + ',' + decimalPart + ' €';
  }

 
  private wrapText(text: string, maxWidth: number, fontSize: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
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
    
    // Le guard JWT garantit que req.user existe
    const user = req.user;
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
