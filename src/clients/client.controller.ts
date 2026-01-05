import { 
  Controller, 
  Post, 
  Body, 
  Get, 
  Query, 
  Delete, 
  Param, 
  UseGuards, 
  Request,
  UnauthorizedException
} from '@nestjs/common';
import { ClientService } from './client.service';
import { CreateClientDto } from '../dto/create-client.dto';
import { CreateSubUserDto } from '../dto/create-sub-user.dto';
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
    // req.user.userId doit provenir du token JWT décodé
    // Si vous n'avez pas encore de guard, vous pouvez temporairement utiliser un userId en dur pour tester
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
}