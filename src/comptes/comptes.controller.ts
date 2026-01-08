import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Req,
  BadRequestException,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiQuery, ApiTags, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { ComptesService } from './comptes.service';
import { CreateCompteDto } from '../dto/create-compte.dto';
import { UpdateCompteDto } from '../dto/update-compte.dto';
import { CreateContactDto, UpdateContactDto } from '../dto/create-contact.dto';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Comptes')
@Controller('comptes')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class ComptesController {
  constructor(private readonly comptesService: ComptesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all comptes with filters and pagination' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiQuery({ name: 'search', required: false, description: 'Search in raison sociale' })
  @ApiQuery({ name: 'ville', required: false, description: 'Filter by ville' })
  @ApiQuery({ name: 'actif', required: false, type: Boolean, description: 'Filter by actif status' })
  @ApiResponse({ status: 200, description: 'List of comptes' })
  async findAll(
    @Req() req: Request & { user?: any },
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('ville') ville?: string,
    @Query('actif') actif?: string,
  ) {
    const user = req.user;
    // ⚠️ MODE TEST : Pas de vérification d'auth
    const clientId = this.getClientId(user, req);

    const actifBool = actif === 'true' ? true : actif === 'false' ? false : undefined;

    return this.comptesService.findAll(
      clientId,
      page ? +page : 1,
      limit ? +limit : 10,
      search,
      ville,
      actifBool,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a compte by ID' })
  @ApiResponse({ status: 200, description: 'Compte details' })
  @ApiResponse({ status: 404, description: 'Compte not found' })
  async findOne(@Req() req: Request & { user?: any }, @Param('id', ParseIntPipe) id: number) {
    const user = req.user;
    // ⚠️ MODE TEST : Pas de vérification d'auth
    const clientId = this.getClientId(user, req);

    return this.comptesService.findOne(id, clientId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new compte' })
  @ApiResponse({ status: 201, description: 'Compte created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  async create(@Req() req: Request & { user?: any }, @Body() createCompteDto: CreateCompteDto) {
    console.log('📥 [POST /comptes] Données reçues:', JSON.stringify(createCompteDto, null, 2));
    console.log('📥 [POST /comptes] Type de clientId:', typeof createCompteDto.clientId);
    console.log('📥 [POST /comptes] User:', req.user ? 'présent' : 'absent');
    
    const user = req.user;
    
    // ⚠️ MODE TEST : Skip authentication check
    if (!user) {
      console.log('⚠️ MODE TEST: Création sans authentification');
      try {
        const result = await this.comptesService.create(createCompteDto);
        console.log('✅ [POST /comptes] Compte créé avec succès:', result.id);
        return result;
      } catch (error) {
        console.error('❌ [POST /comptes] Erreur lors de la création:', error);
        throw error;
      }
    }

    // Pour les utilisateurs non-admin, utiliser automatiquement leur clientId
    if (!user.isSaasAdmin) {
      const userClientId = this.getClientId(user, req);
      console.log('🔍 [POST /comptes] ClientId de l\'utilisateur:', userClientId);
      console.log('🔍 [POST /comptes] ClientId dans la requête:', createCompteDto.clientId);
      
      // Si le clientId fourni ne correspond pas au clientId de l'utilisateur, le remplacer
      if (createCompteDto.clientId !== userClientId) {
        console.log('⚠️ [POST /comptes] ClientId incorrect, utilisation du clientId de l\'utilisateur');
        createCompteDto.clientId = userClientId;
      }
    }

    try {
      const result = await this.comptesService.create(createCompteDto);
      console.log('✅ [POST /comptes] Compte créé avec succès:', result.id);
      return result;
    } catch (error) {
      console.error('❌ [POST /comptes] Erreur lors de la création:', error);
      throw error;
    }
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a compte' })
  @ApiResponse({ status: 200, description: 'Compte updated successfully' })
  @ApiResponse({ status: 404, description: 'Compte not found' })
  async update(
    @Req() req: Request & { user?: any },
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCompteDto: UpdateCompteDto,
  ) {
    const user = req.user;
    // ⚠️ MODE TEST : Pas de vérification d'auth
    const clientId = this.getClientId(user, req);

    return this.comptesService.update(id, clientId, updateCompteDto);
  }

  @Patch(':id/toggle-actif')
  @ApiOperation({ summary: 'Toggle actif status of a compte' })
  @ApiResponse({ status: 200, description: 'Compte actif status toggled' })
  @ApiResponse({ status: 404, description: 'Compte not found' })
  async toggleActif(@Req() req: Request & { user?: any }, @Param('id', ParseIntPipe) id: number) {
    const user = req.user;
    // ⚠️ MODE TEST : Pas de vérification d'auth
    const clientId = this.getClientId(user, req);

    return this.comptesService.toggleActif(id, clientId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a compte' })
  @ApiResponse({ status: 200, description: 'Compte deleted successfully' })
  @ApiResponse({ status: 404, description: 'Compte not found' })
  async remove(@Req() req: Request & { user?: any }, @Param('id', ParseIntPipe) id: number) {
    const user = req.user;
    // ⚠️ MODE TEST : Pas de vérification d'auth
    const clientId = this.getClientId(user, req);

    return this.comptesService.remove(id, clientId);
  }

  @Get(':id/contacts')
  @ApiOperation({ summary: 'Get all contacts for a compte' })
  @ApiResponse({ status: 200, description: 'List of contacts for the compte' })
  @ApiResponse({ status: 404, description: 'Compte not found' })
  async getContacts(@Req() req: Request & { user?: any }, @Param('id', ParseIntPipe) id: number) {
    const user = req.user;
    const clientId = this.getClientId(user, req);

    return this.comptesService.getContacts(id, clientId);
  }

  @Post(':id/contacts')
  @ApiOperation({ summary: 'Ajouter un contact à un compte' })
  @ApiBody({
    type: CreateContactDto,
    description: 'Données du contact à créer',
    examples: {
      exemple1: {
        summary: 'Contact complet',
        value: {
          nom: 'Jean Dupont',
          email: 'jean.dupont@example.com',
          telephone: '0601020304'
        }
      }
    }
  })
  @ApiResponse({ status: 201, description: 'Contact ajouté avec succès' })
  @ApiResponse({ status: 404, description: 'Compte non trouvé' })
  async addContact(
    @Req() req: Request & { user?: any },
    @Param('id', ParseIntPipe) id: number,
    @Body() contactData: CreateContactDto,
  ) {
    console.log('📥 [POST /comptes/:id/contacts] Données reçues:', JSON.stringify(contactData, null, 2));
    console.log('📥 [POST /comptes/:id/contacts] Compte ID:', id);
    
    const user = req.user;
    const clientId = this.getClientId(user, req);
    
    console.log('📥 [POST /comptes/:id/contacts] Client ID:', clientId);

    try {
      const result = await this.comptesService.addContact(id, clientId, contactData);
      console.log('✅ [POST /comptes/:id/contacts] Contact ajouté avec succès:', result.id);
      return result;
    } catch (error) {
      console.error('❌ [POST /comptes/:id/contacts] Erreur lors de l\'ajout du contact:', error);
      throw error;
    }
  }

  @Put(':id/contacts/:contactId')
  @ApiOperation({ summary: 'Modifier un contact' })
  @ApiBody({
    type: UpdateContactDto,
    description: 'Données du contact à modifier',
    examples: {
      exemple1: {
        summary: 'Modifier le nom',
        value: {
          nom: 'Jean-Pierre Dupont'
        }
      },
      exemple2: {
        summary: 'Modifier tout',
        value: {
          nom: 'Jean-Pierre Dupont',
          email: 'jp.dupont@example.com',
          telephone: '0612345678'
        }
      }
    }
  })
  @ApiResponse({ status: 200, description: 'Contact modifié avec succès' })
  @ApiResponse({ status: 404, description: 'Contact non trouvé' })
  async updateContact(
    @Req() req: Request & { user?: any },
    @Param('id', ParseIntPipe) id: number,
    @Param('contactId', ParseIntPipe) contactId: number,
    @Body() contactData: UpdateContactDto,
  ) {
    const user = req.user;
    const clientId = this.getClientId(user, req);

    return this.comptesService.updateContact(id, contactId, clientId, contactData);
  }

  @Delete(':id/contacts/:contactId')
  @ApiOperation({ summary: 'Supprimer un contact' })
  @ApiResponse({ status: 200, description: 'Contact supprimé avec succès' })
  @ApiResponse({ status: 404, description: 'Contact non trouvé' })
  async deleteContact(
    @Req() req: Request & { user?: any },
    @Param('id', ParseIntPipe) id: number,
    @Param('contactId', ParseIntPipe) contactId: number,
  ) {
    const user = req.user;
    const clientId = this.getClientId(user, req);

    return this.comptesService.deleteContact(id, contactId, clientId);
  }

  @Get(':id/factures')
  @ApiOperation({ summary: 'Get all factures for a compte' })
  @ApiResponse({ status: 200, description: 'List of factures for the compte' })
  @ApiResponse({ status: 404, description: 'Compte not found' })
  async getFactures(@Req() req: Request & { user?: any }, @Param('id', ParseIntPipe) id: number) {
    const user = req.user;
    const clientId = this.getClientId(user, req);

    return this.comptesService.getFactures(id, clientId);
  }

  private getClientId(user: any, req?: any): number {
    // ⚠️ MODE TEST : Si pas d'user authentifié, utiliser clientId=1
    if (!user) {
      console.log('⚠️ MODE TEST: Utilisation du clientId=1 par défaut');
      return 1;
    }

    // 1️⃣ Vérifier le header X-Current-Client-Id
    if (req && req.headers && req.headers['x-current-client-id']) {
      const headerClientId = parseInt(req.headers['x-current-client-id'], 10);
      if (!isNaN(headerClientId)) {
        // Vérifier que l'utilisateur a accès à ce client
        const clientIds = (user.clients || []).map((c: any) => c.clientId || c.id);
        if (clientIds.includes(headerClientId)) {
          console.log(`✅ Utilisation du clientId depuis header: ${headerClientId}`);
          return headerClientId;
        }
      }
    }

    // 2️⃣ Vérifier le paramètre query ?clientId
    if (req && req.query && req.query.clientId) {
      const queryClientId = parseInt(req.query.clientId, 10);
      if (!isNaN(queryClientId)) {
        const clientIds = (user.clients || []).map((c: any) => c.clientId || c.id);
        if (clientIds.includes(queryClientId)) {
          console.log(`✅ Utilisation du clientId depuis query: ${queryClientId}`);
          return queryClientId;
        }
      }
    }
    
    // 3️⃣ Fallback : utiliser le premier client (rétrocompatibilité)
    if (user.clients && user.clients.length > 0) {
      const firstClientId = user.clients[0].clientId || user.clients[0].id;
      console.log(`✅ Utilisation du premier clientId: ${firstClientId}`);
      return firstClientId;
    }
    throw new BadRequestException('User has no associated client');
  }
}
