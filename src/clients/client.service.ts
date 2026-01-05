import { Injectable, ConflictException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Client } from '../entities/Client';
import { User } from '../entities/User';
import { ClientUser } from '../entities/ClientUser';
import { CreateClientDto } from '../dto/create-client.dto';
import { CreateSubUserDto } from '../dto/create-sub-user.dto';

@Injectable()
export class ClientService {
  constructor(
    @InjectRepository(Client)
    private clientsRepository: Repository<Client>,

    @InjectRepository(User)
    private usersRepository: Repository<User>,

    @InjectRepository(ClientUser)
    private clientUsersRepository: Repository<ClientUser>,
  ) {}

  async create(createClientDto: CreateClientDto) {
    try {
      console.log('📥 Données reçues:', JSON.stringify(createClientDto, null, 2));
      
      // 1️⃣ Vérifier si l'email du user existe déjà
      const existingUser = await this.usersRepository.findOne({ 
        where: { email: createClientDto.userEmail } 
      });
      if (existingUser) {
        throw new ConflictException('Cet email utilisateur est déjà utilisé');
      }

      // 2️⃣ Hash du mot de passe
      const hashedPassword = await bcrypt.hash(createClientDto.password, 10);

      // 3️⃣ Créer le User
      const user = this.usersRepository.create({
        prenom: createClientDto.prenom,
        nom: createClientDto.nom,
        email: createClientDto.userEmail,
        passwordHash: hashedPassword,
        actif: true,
        isSaasAdmin: false,
      });
      const savedUser = await this.usersRepository.save(user);

      // 4️⃣ Créer le Client
      const client = this.clientsRepository.create({
        nom: createClientDto.nomClient,
        email: createClientDto.clientEmail ?? createClientDto.userEmail,
        editeur_facture: createClientDto.editeur_facture ?? true,
        siret: createClientDto.siret || null,
        raison_sociale: createClientDto.raison_sociale || null,
        adresse_ligne1: createClientDto.adresse_ligne1 || null,
        adresse_ligne2: createClientDto.adresse_ligne2 || null,
        code_postal: createClientDto.code_postal || null,
        ville: createClientDto.ville || null,
        pays: createClientDto.pays || 'France',
        commentaire: createClientDto.commentaire || null,
      });
      const savedClient = await this.clientsRepository.save(client);

      // 5️⃣ Créer la liaison ClientUser avec rôle Admin
      const clientUser = this.clientUsersRepository.create({
        client: savedClient,
        user: savedUser,
        role: 'Admin',
      });
      await this.clientUsersRepository.save(clientUser);

      // 6️⃣ Retourner le client avec les infos du user
      return {
        client: savedClient,
        user: {
          id: savedUser.id,
          prenom: savedUser.prenom,
          nom: savedUser.nom,
          email: savedUser.email,
        },
        message: 'Client et utilisateur créés avec succès',
      };
    } catch (error) {
      console.error('❌ Erreur lors de la création du client:', error);
      throw error;
    }
  }

  /**
   * 🆕 Créer un sous-utilisateur (par un Admin)
   */
  async createSubUser(adminUserId: number, createSubUserDto: CreateSubUserDto) {
    console.log(`👤 Admin ${adminUserId} essaie de créer un sous-utilisateur`);

    // 1️⃣ Vérifier que l'email n'existe pas déjà
    const existingUser = await this.usersRepository.findOne({ 
      where: { email: createSubUserDto.email } 
    });
    if (existingUser) {
      throw new ConflictException('Cet email est déjà utilisé');
    }

    // 2️⃣ Trouver le Client lié à cet Admin
    const adminLink = await this.clientUsersRepository.findOne({ 
      where: { user: { id: adminUserId } },
      relations: ['client', 'user'] 
    });

    if (!adminLink) {
      throw new NotFoundException('Admin non lié à un client');
    }

    // 3️⃣ Vérifier que l'utilisateur connecté est bien un Admin
    if (adminLink.role !== 'Admin') {
      throw new ForbiddenException('Seul un Admin peut créer des utilisateurs');
    }

    // 4️⃣ Hash du mot de passe
    const hashedPassword = await bcrypt.hash(createSubUserDto.password, 10);

    // 5️⃣ Créer le nouvel utilisateur
    const newUser = this.usersRepository.create({
      prenom: createSubUserDto.prenom,
      nom: createSubUserDto.nom,
      email: createSubUserDto.email,
      passwordHash: hashedPassword,
      actif: true,
      isSaasAdmin: false,
    });
    const savedUser = await this.usersRepository.save(newUser);

    // 6️⃣ Lier ce nouvel utilisateur au même Client (rôle Utilisateur)
    const newLink = this.clientUsersRepository.create({
      client: adminLink.client,
      user: savedUser,
      role: 'Utilisateur', // ✅ Utilisateur standard (pas Admin)
    });
    await this.clientUsersRepository.save(newLink);

    console.log(`✅ Sous-utilisateur ${savedUser.email} créé pour le client ${adminLink.client.nom}`);

    // 7️⃣ Retourner les infos (sans le mot de passe)
    return {
      id: savedUser.id,
      prenom: savedUser.prenom,
      nom: savedUser.nom,
      email: savedUser.email,
      role: 'Utilisateur',
      clientId: adminLink.client.id,
      message: 'Utilisateur créé avec succès',
    };
  }

  /**
   * 🆕 Supprimer un sous-utilisateur (par un Admin)
   */
  async removeSubUser(adminUserId: number, userIdToDelete: number) {
    console.log(`🗑️ Admin ${adminUserId} essaie de supprimer l'utilisateur ${userIdToDelete}`);

    // 1️⃣ Récupérer les liens de l'admin et de l'utilisateur à supprimer
    const adminLink = await this.clientUsersRepository.findOne({ 
      where: { user: { id: adminUserId } },
      relations: ['client', 'user']
    });
    
    const targetLink = await this.clientUsersRepository.findOne({ 
      where: { user: { id: userIdToDelete } },
      relations: ['user', 'client']
    });

    // 2️⃣ Vérifications de sécurité
    if (!adminLink) {
      throw new NotFoundException('Admin non trouvé');
    }

    if (adminLink.role !== 'Admin') {
      throw new ForbiddenException('Seul un Admin peut supprimer des utilisateurs');
    }

    if (!targetLink) {
      throw new NotFoundException('Utilisateur à supprimer non trouvé');
    }

    // 3️⃣ Vérifier qu'ils appartiennent au même Client
    if (adminLink.client.id !== targetLink.client.id) {
      throw new ForbiddenException('Vous ne pouvez supprimer que les utilisateurs de votre organisation');
    }

    // 4️⃣ Empêcher un admin de se supprimer lui-même
    if (adminUserId === userIdToDelete) {
      throw new ForbiddenException('Vous ne pouvez pas vous supprimer vous-même');
    }

    // 5️⃣ Empêcher de supprimer un autre admin
    if (targetLink.role === 'Admin') {
      throw new ForbiddenException('Vous ne pouvez pas supprimer un autre administrateur');
    }

    // 6️⃣ Supprimer le lien et l'utilisateur
    await this.clientUsersRepository.remove(targetLink);
    await this.usersRepository.delete(userIdToDelete);

    console.log(`✅ Utilisateur ${userIdToDelete} supprimé avec succès`);

    return { 
      message: 'Utilisateur supprimé avec succès',
      deletedUserId: userIdToDelete 
    };
  }

  /**
   * 🆕 Lister tous les utilisateurs du Client de l'admin
   */
  async getClientUsers(adminUserId: number) {
    console.log(`🔍 [CLIENT SERVICE] getClientUsers appelé avec adminUserId: ${adminUserId}`);
    
    // 1️⃣ Trouver le Client de l'admin
    const adminLink = await this.clientUsersRepository.findOne({ 
      where: { user: { id: adminUserId } },
      relations: ['client']
    });

    if (!adminLink) {
      console.error(`❌ [CLIENT SERVICE] Admin avec userId ${adminUserId} non trouvé dans ClientUser`);
      throw new NotFoundException('Admin non trouvé ou non lié à un client');
    }

    console.log(`✅ [CLIENT SERVICE] Admin trouvé, clientId: ${adminLink.client.id}`);

    // 2️⃣ Récupérer tous les utilisateurs de ce Client
    const clientUsers = await this.clientUsersRepository.find({
      where: { client: { id: adminLink.client.id } },
      relations: ['user'],
      order: { created_at: 'DESC' }
    });

    console.log(`✅ [CLIENT SERVICE] ${clientUsers.length} utilisateur(s) trouvé(s) pour le client ${adminLink.client.id}`);

    // 3️⃣ Formater la réponse
    const formattedUsers = clientUsers.map(cu => ({
      id: cu.user.id,
      prenom: cu.user.prenom,
      nom: cu.user.nom,
      email: cu.user.email,
      role: cu.role,
      actif: cu.user.actif,
      createdAt: cu.created_at ? new Date(cu.created_at).toISOString() : null,
    }));

    console.log(`✅ [CLIENT SERVICE] Utilisateurs formatés:`, formattedUsers);
    return formattedUsers;
  }

  // Méthodes existantes
  findAll() {
    return this.clientsRepository.find();
  }

  async findBySiret(siret: string): Promise<Client | null> {
    if (!siret) return null;
    const found = await this.clientsRepository.findOne({ where: { siret } });
    return found || null;
  }

  async search(query: string): Promise<Client[]> {
    if (!query || query.length < 2) return [];
    const searchTerm = `%${query}%`;
    return this.clientsRepository
      .createQueryBuilder('client')
      .where('client.siret LIKE :search', { search: searchTerm })
      .orWhere('client.raison_sociale LIKE :search', { search: searchTerm })
      .orWhere('client.nom LIKE :search', { search: searchTerm })
      .limit(10)
      .getMany();
  }
}