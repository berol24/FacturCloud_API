import { 
  Controller, 
  Post, 
  Body, 
  Get, 
  Query, 
  Delete, 
  Put,
  Param, 
  UseGuards, 
  Request,
  UnauthorizedException,
  ForbiddenException
} from '@nestjs/common';
import { ClientService } from './client.service';
import { CreateClientDto } from '../dto/create-client.dto';
import { CreateSubUserDto } from '../dto/create-sub-user.dto';
import { UpdateClientDto } from '../dto/update-client.dto';
import { CreateAdditionalClientDto } from '../dto/create-additional-client.dto';
import { UpdateSubUserDto } from '../dto/update-sub-user.dto';
import { 
  ApiOperation, 
  ApiResponse, 
  ApiBody, 
  ApiBearerAuth, 
  ApiTags,
  ApiParam 
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Clients')
@Controller('clients')
export class ClientController {
  constructor(private readonly clientService: ClientService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new client' })
  @ApiBody({ type: CreateClientDto })
  @ApiResponse({ status: 201, description: 'Client created successfully' })
  async create(@Body() body: CreateClientDto) {
    return this.clientService.create(body);
  }

  @Post('additional')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Créer une nouvelle entreprise (pour utilisateur connecté)',
    description: 'Permet à un utilisateur connecté de créer une nouvelle entreprise et de s\'y lier avec le rôle Admin'
  })
  @ApiBody({ type: CreateAdditionalClientDto })
  @ApiResponse({ 
    status: 201, 
    description: 'Entreprise créée avec succès'
  })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  async createAdditionalCompany(@Request() req, @Body() body: CreateAdditionalClientDto) {
    const userId = req.user?.userId || req.user?.id || req.user?.sub;
    
    if (!userId) {
      throw new UnauthorizedException('Utilisateur non authentifié. Veuillez vous connecter.');
    }

    try {
      return await this.clientService.createAdditionalCompany(userId, body);
    } catch (error) {
      console.error('❌ Erreur lors de la création de l\'entreprise:', error);
      throw error;
    }
  }

  @Get()
  @ApiOperation({ summary: 'Get all clients or find by SIRET or search' })
  async findAll(@Query('siret') siret?: string, @Query('search') search?: string) {
    if (siret) {
      const found = await this.clientService.findBySiret(siret);
      return found ? [found] : [];
    }
    if (search) {
      return this.clientService.search(search);
    }
    return this.clientService.findAll();
  }

  // ========== NOUVELLES ROUTES POUR LA GESTION DES UTILISATEURS ==========

  /**
   * 🆕 Créer un sous-utilisateur (Admin seulement)
   */
  @Post('users')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Ajouter un nouvel utilisateur à l\'organisation (Admin uniquement)',
    description: 'Permet à un administrateur de créer un nouvel utilisateur standard avec des identifiants de connexion'
  })
  @ApiBody({ type: CreateSubUserDto })
  @ApiResponse({ 
    status: 201, 
    description: 'Utilisateur créé avec succès',
    schema: {
      example: {
        id: 5,
        prenom: 'Jean',
        nom: 'Dupont',
        email: 'jean.dupont@example.com',
        role: 'Utilisateur',
        clientId: 1,
        message: 'Utilisateur créé avec succès'
      }
    }
  })
  @ApiResponse({ status: 403, description: 'Accès interdit - Seul un Admin peut créer des utilisateurs' })
  @ApiResponse({ status: 409, description: 'Cet email est déjà utilisé' })
  async addUser(@Request() req, @Body() createSubUserDto: CreateSubUserDto) {
    // req.user doit provenir du JWT décodé par le Guard
    const adminUserId = req.user?.userId || req.user?.id || req.user?.sub;
    
    if (!adminUserId) {
      throw new UnauthorizedException('Utilisateur non authentifié. Veuillez vous connecter.');
    }

    try {
      return await this.clientService.createSubUser(adminUserId, createSubUserDto);
    } catch (error) {
      console.error('❌ Erreur lors de la création de l\'utilisateur:', error);
      throw error;
    }
  }

  /**
   * 🆕 Lister tous les utilisateurs de l'organisation
   */
  @Get('users')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Lister tous les utilisateurs de l\'organisation',
    description: 'Retourne la liste de tous les utilisateurs appartenant au même client que l\'admin connecté'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Liste des utilisateurs',
    schema: {
      example: [
        {
          id: 1,
          prenom: 'Marie',
          nom: 'Martin',
          email: 'marie.martin@example.com',
          role: 'Admin',
          actif: true,
          createdAt: '2024-01-15T10:30:00Z'
        },
        {
          id: 5,
          prenom: 'Jean',
          nom: 'Dupont',
          email: 'jean.dupont@example.com',
          role: 'Utilisateur',
          actif: true,
          createdAt: '2024-01-20T14:22:00Z'
        }
      ]
    }
  })
  async getUsers(@Request() req) {
    console.log('🔍 [GET /clients/users] req.user:', JSON.stringify(req.user, null, 2));
    
    const adminUserId = req.user?.userId || req.user?.id || req.user?.sub;
    
    if (!adminUserId) {
      console.error('❌ [GET /clients/users] Aucun adminUserId trouvé dans req.user');
      throw new UnauthorizedException('Utilisateur non authentifié. Veuillez vous connecter.');
    }

    console.log('✅ [GET /clients/users] adminUserId:', adminUserId);

    try {
      const users = await this.clientService.getClientUsers(adminUserId);
      console.log('✅ [GET /clients/users] Utilisateurs récupérés:', users.length);
      return users;
    } catch (error) {
      console.error('❌ [GET /clients/users] Erreur lors de la récupération des utilisateurs:', error);
      throw error;
    }
  }

  /**
   * 🆕 Modifier un utilisateur (Admin seulement)
   */
  @Put('users/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Modifier un utilisateur de l\'organisation (Admin uniquement)',
    description: 'Permet à un administrateur de modifier les informations d\'un utilisateur standard'
  })
  @ApiParam({ name: 'id', description: 'ID de l\'utilisateur à modifier', type: Number })
  @ApiBody({ type: UpdateSubUserDto })
  @ApiResponse({ 
    status: 200, 
    description: 'Utilisateur modifié avec succès'
  })
  @ApiResponse({ status: 403, description: 'Accès interdit - Action non autorisée' })
  @ApiResponse({ status: 404, description: 'Utilisateur non trouvé' })
  @ApiResponse({ status: 409, description: 'Email déjà utilisé' })
  async updateUser(@Request() req, @Param('id') id: string, @Body() body: UpdateSubUserDto) {
    const adminUserId = req.user?.userId || req.user?.id || req.user?.sub;
    
    if (!adminUserId) {
      throw new UnauthorizedException('Utilisateur non authentifié. Veuillez vous connecter.');
    }

    try {
      return await this.clientService.updateSubUser(adminUserId, +id, body);
    } catch (error) {
      console.error('❌ Erreur lors de la modification de l\'utilisateur:', error);
      throw error;
    }
  }

  /**
   * 🆕 Supprimer un utilisateur (Admin seulement)
   */
  @Delete('users/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Supprimer un utilisateur de l\'organisation (Admin uniquement)',
    description: 'Permet à un administrateur de supprimer un utilisateur standard de son organisation'
  })
  @ApiParam({ name: 'id', description: 'ID de l\'utilisateur à supprimer', type: Number })
  @ApiResponse({ 
    status: 200, 
    description: 'Utilisateur supprimé avec succès',
    schema: {
      example: {
        message: 'Utilisateur supprimé avec succès',
        deletedUserId: 5
      }
    }
  })
  @ApiResponse({ status: 403, description: 'Accès interdit - Action non autorisée' })
  @ApiResponse({ status: 404, description: 'Utilisateur non trouvé' })
  async removeUser(@Request() req, @Param('id') id: string) {
    const adminUserId = req.user?.userId || req.user?.id || req.user?.sub;
    
    if (!adminUserId) {
      throw new UnauthorizedException('Utilisateur non authentifié. Veuillez vous connecter.');
    }

    try {
      return await this.clientService.removeSubUser(adminUserId, +id);
    } catch (error) {
      console.error('❌ Erreur lors de la suppression de l\'utilisateur:', error);
      throw error;
    }
  }

  /**
   * 🆕 Ajouter un utilisateur existant à une entreprise (Admin seulement)
   */
  @Post(':clientId/users/:userId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Ajouter un utilisateur existant à une entreprise (Admin uniquement)',
    description: 'Permet à un administrateur d\'affilier un utilisateur existant à son entreprise'
  })
  @ApiParam({ name: 'clientId', description: 'ID de l\'entreprise', type: Number })
  @ApiParam({ name: 'userId', description: 'ID de l\'utilisateur à ajouter', type: Number })
  @ApiResponse({ 
    status: 200, 
    description: 'Utilisateur ajouté à l\'entreprise avec succès'
  })
  @ApiResponse({ status: 403, description: 'Accès interdit' })
  @ApiResponse({ status: 404, description: 'Utilisateur ou entreprise non trouvé' })
  @ApiResponse({ status: 409, description: 'Utilisateur déjà affilié à cette entreprise' })
  async addUserToClient(
    @Request() req, 
    @Param('clientId') clientId: string,
    @Param('userId') userId: string,
    @Body() body?: { role?: 'Admin' | 'Utilisateur' }
  ) {
    const adminUserId = req.user?.userId || req.user?.id || req.user?.sub;
    
    if (!adminUserId) {
      throw new UnauthorizedException('Utilisateur non authentifié. Veuillez vous connecter.');
    }

    try {
      return await this.clientService.addUserToClient(
        adminUserId, 
        +clientId, 
        +userId, 
        body?.role || 'Utilisateur'
      );
    } catch (error) {
      console.error('❌ Erreur lors de l\'ajout de l\'utilisateur à l\'entreprise:', error);
      throw error;
    }
  }

  /**
   * 🆕 Retirer un utilisateur d'une entreprise (Admin seulement)
   */
  @Delete(':clientId/users/:userId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Retirer un utilisateur d\'une entreprise (Admin uniquement)',
    description: 'Permet à un administrateur de retirer un utilisateur de son entreprise'
  })
  @ApiParam({ name: 'clientId', description: 'ID de l\'entreprise', type: Number })
  @ApiParam({ name: 'userId', description: 'ID de l\'utilisateur à retirer', type: Number })
  @ApiResponse({ 
    status: 200, 
    description: 'Utilisateur retiré de l\'entreprise avec succès'
  })
  @ApiResponse({ status: 403, description: 'Accès interdit' })
  @ApiResponse({ status: 404, description: 'Utilisateur non affilié à cette entreprise' })
  async removeUserFromClient(
    @Request() req,
    @Param('clientId') clientId: string,
    @Param('userId') userId: string
  ) {
    const adminUserId = req.user?.userId || req.user?.id || req.user?.sub;
    
    if (!adminUserId) {
      throw new UnauthorizedException('Utilisateur non authentifié. Veuillez vous connecter.');
    }

    try {
      return await this.clientService.removeUserFromClient(adminUserId, +clientId, +userId);
    } catch (error) {
      console.error('❌ Erreur lors du retrait de l\'utilisateur de l\'entreprise:', error);
      throw error;
    }
  }

  /**
   * 🆕 Récupérer toutes les entreprises d'un utilisateur
   */
  @Get('my-companies')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Récupérer toutes les entreprises de l\'utilisateur connecté',
    description: 'Retourne la liste de toutes les entreprises auxquelles l\'utilisateur est affilié'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Liste des entreprises de l\'utilisateur'
  })
  async getMyCompanies(@Request() req) {
    const userId = req.user?.userId || req.user?.id || req.user?.sub;
    
    if (!userId) {
      throw new UnauthorizedException('Utilisateur non authentifié. Veuillez vous connecter.');
    }

    try {
      return await this.clientService.getUserClients(userId);
    } catch (error) {
      console.error('❌ Erreur lors de la récupération des entreprises:', error);
      throw error;
    }
  }

  /**
   * 🆕 Récupérer toutes les entreprises d'un utilisateur spécifique (Admin uniquement)
   */
  @Get('users/:userId/companies')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Récupérer toutes les entreprises d\'un utilisateur spécifique (Admin uniquement)',
    description: 'Permet à un administrateur de récupérer la liste de toutes les entreprises auxquelles un utilisateur est affilié'
  })
  @ApiParam({ name: 'userId', description: 'ID de l\'utilisateur', type: Number })
  @ApiResponse({ 
    status: 200, 
    description: 'Liste des entreprises de l\'utilisateur'
  })
  @ApiResponse({ status: 403, description: 'Accès interdit - Admin uniquement' })
  @ApiResponse({ status: 404, description: 'Utilisateur non trouvé' })
  async getUserCompanies(@Request() req, @Param('userId') userId: string) {
    const adminUserId = req.user?.userId || req.user?.id || req.user?.sub;
    
    if (!adminUserId) {
      throw new UnauthorizedException('Utilisateur non authentifié. Veuillez vous connecter.');
    }

    try {
      // Récupérer les entreprises de l'utilisateur
      // Le service vérifiera les permissions si nécessaire
      return await this.clientService.getUserClientsForAdmin(adminUserId, +userId);
    } catch (error) {
      console.error('❌ Erreur lors de la récupération des entreprises de l\'utilisateur:', error);
      throw error;
    }
  }

  /**
   * 🆕 Récupérer une entreprise par ID (avec vérification d'accès)
   */
  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Récupérer les informations d\'une entreprise',
    description: 'Retourne les informations d\'une entreprise si l\'utilisateur y a accès'
  })
  @ApiParam({ name: 'id', description: 'ID de l\'entreprise', type: Number })
  @ApiResponse({ 
    status: 200, 
    description: 'Informations de l\'entreprise'
  })
  @ApiResponse({ status: 404, description: 'Entreprise non trouvée ou accès non autorisé' })
  async getClient(@Request() req, @Param('id') id: string) {
    const userId = req.user?.userId || req.user?.id || req.user?.sub;
    
    if (!userId) {
      throw new UnauthorizedException('Utilisateur non authentifié. Veuillez vous connecter.');
    }

    try {
      return await this.clientService.findOne(+id, userId);
    } catch (error) {
      console.error('❌ Erreur lors de la récupération de l\'entreprise:', error);
      throw error;
    }
  }

  /**
   * 🆕 Mettre à jour une entreprise (admin uniquement)
   */
  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Mettre à jour les informations d\'une entreprise (Admin uniquement)',
    description: 'Permet à un administrateur de modifier les informations de son entreprise'
  })
  @ApiParam({ name: 'id', description: 'ID de l\'entreprise', type: Number })
  @ApiBody({ type: UpdateClientDto })
  @ApiResponse({ 
    status: 200, 
    description: 'Entreprise mise à jour avec succès'
  })
  @ApiResponse({ status: 403, description: 'Accès interdit - Admin uniquement' })
  @ApiResponse({ status: 404, description: 'Entreprise non trouvée' })
  async updateClient(@Request() req, @Param('id') id: string, @Body() body: UpdateClientDto) {
    const userId = req.user?.userId || req.user?.id || req.user?.sub;
    
    if (!userId) {
      throw new UnauthorizedException('Utilisateur non authentifié. Veuillez vous connecter.');
    }

    try {
      return await this.clientService.update(+id, userId, body);
    } catch (error) {
      console.error('❌ Erreur lors de la mise à jour de l\'entreprise:', error);
      throw error;
    }
  }

  /**
   * 🆕 Supprimer une entreprise affiliée (admin uniquement)
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Supprimer une entreprise affiliée (Admin uniquement)',
    description: 'Permet à un administrateur de supprimer son affiliation à une entreprise. Si c\'est le dernier utilisateur, l\'entreprise est supprimée complètement.'
  })
  @ApiParam({ name: 'id', description: 'ID de l\'entreprise à supprimer', type: Number })
  @ApiResponse({ 
    status: 200, 
    description: 'Entreprise supprimée ou affiliation retirée avec succès'
  })
  @ApiResponse({ status: 403, description: 'Accès interdit - Admin uniquement' })
  @ApiResponse({ status: 404, description: 'Entreprise non trouvée' })
  async deleteClient(@Request() req, @Param('id') id: string) {
    const userId = req.user?.userId || req.user?.id || req.user?.sub;
    
    if (!userId) {
      throw new UnauthorizedException('Utilisateur non authentifié. Veuillez vous connecter.');
    }

    try {
      return await this.clientService.removeClientAffiliation(userId, +id);
    } catch (error) {
      console.error('❌ Erreur lors de la suppression de l\'entreprise:', error);
      throw error;
    }
  }
}