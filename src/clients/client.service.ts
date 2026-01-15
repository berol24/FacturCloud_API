import { Injectable, ConflictException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Client } from '../entities/Client';
import { User } from '../entities/User';
import { ClientUser } from '../entities/ClientUser';
import { CreateClientDto } from '../dto/create-client.dto';
import { CreateSubUserDto } from '../dto/create-sub-user.dto';
import { UpdateClientDto } from '../dto/update-client.dto';
import { CreateAdditionalClientDto } from '../dto/create-additional-client.dto';
import { UpdateSubUserDto } from '../dto/update-sub-user.dto';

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
        iban: createClientDto.iban || null,
        bic: createClientDto.bic || null,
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

    // 2️⃣ Récupérer tous les clients de l'admin
    const adminLinks = await this.clientUsersRepository.find({ 
      where: { user: { id: adminUserId } },
      relations: ['client', 'user'] 
    });

    if (adminLinks.length === 0) {
      throw new NotFoundException('Admin non lié à un client');
    }

    // 3️⃣ Vérifier que l'utilisateur connecté est bien un Admin d'au moins un client
    const isAdmin = adminLinks.some(link => link.role === 'Admin');
    if (!isAdmin) {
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

    // 6️⃣ Lier l'utilisateur aux entreprises spécifiées (ou à toutes les entreprises de l'admin si aucune spécifiée)
    const clientIdsToLink = createSubUserDto.clientIds && createSubUserDto.clientIds.length > 0
      ? createSubUserDto.clientIds
      : adminLinks.filter(link => link.role === 'Admin').map(link => link.client.id);

    // Vérifier que l'admin a accès à toutes les entreprises demandées
    const adminClientIds = adminLinks.filter(link => link.role === 'Admin').map(link => link.client.id);
    const invalidClientIds = clientIdsToLink.filter(id => !adminClientIds.includes(id));
    if (invalidClientIds.length > 0) {
      throw new ForbiddenException(`Vous n'avez pas accès aux entreprises: ${invalidClientIds.join(', ')}`);
    }

    // Créer les liaisons
    const createdLinks: Array<{ clientId: number; clientName: string }> = [];
    for (const clientId of clientIdsToLink) {
      const client = await this.clientsRepository.findOne({ where: { id: clientId } });
      if (client) {
        const newLink = this.clientUsersRepository.create({
          client: client,
          user: savedUser,
          role: 'Utilisateur', // ✅ Utilisateur standard (pas Admin)
        });
        await this.clientUsersRepository.save(newLink);
        createdLinks.push({ clientId: client.id, clientName: client.nom });
      }
    }

    console.log(`✅ Sous-utilisateur ${savedUser.email} créé et lié à ${createdLinks.length} entreprise(s)`);

    // 7️⃣ Retourner les infos (sans le mot de passe)
    return {
      id: savedUser.id,
      prenom: savedUser.prenom,
      nom: savedUser.nom,
      email: savedUser.email,
      role: 'Utilisateur',
      clientIds: createdLinks.map(link => link.clientId),
      clients: createdLinks,
      message: 'Utilisateur créé avec succès',
    };
  }

  /**
   * 🆕 Supprimer un sous-utilisateur (par un Admin)
   */
  async removeSubUser(adminUserId: number, userIdToDelete: number) {
    console.log(`🗑️ Admin ${adminUserId} essaie de supprimer l'utilisateur ${userIdToDelete}`);
    
    // 1️⃣ Récupérer tous les liens de l'admin
    const adminLinks = await this.clientUsersRepository.find({
      where: { user: { id: adminUserId } },
      relations: ['client']
    });

    if (adminLinks.length === 0) {
      throw new NotFoundException('Admin non trouvé');
    }

    // Vérifier que l'utilisateur connecté est bien admin d'au moins une entreprise
    const adminClientIds = adminLinks
      .filter(link => link.role === 'Admin')
      .map(link => link.client.id);

    if (adminClientIds.length === 0) {
      throw new ForbiddenException('Seul un Admin peut supprimer des utilisateurs');
    }

    // 2️⃣ Empêcher un admin de se supprimer lui-même
    if (adminUserId === userIdToDelete) {
      throw new ForbiddenException('Vous ne pouvez pas vous supprimer vous-même');
    }

    // 3️⃣ Récupérer tous les liens du user à supprimer
    const targetLinks = await this.clientUsersRepository.find({
      where: { user: { id: userIdToDelete } },
      relations: ['user', 'client']
    });

    if (targetLinks.length === 0) {
      throw new NotFoundException('Utilisateur à supprimer non trouvé');
    }

    // 4️⃣ Empêcher de supprimer un utilisateur qui est admin d'au moins une entreprise
    const isTargetAdminSomewhere = targetLinks.some(link => link.role === 'Admin');
    if (isTargetAdminSomewhere) {
      throw new ForbiddenException('Vous ne pouvez pas supprimer un administrateur');
    }

    // 5️⃣ Ne supprimer que les liens vers les entreprises de l'admin
    const linksToRemove = targetLinks.filter(link => adminClientIds.includes(link.client.id));

    if (linksToRemove.length === 0) {
      throw new ForbiddenException('Vous ne pouvez supprimer que les utilisateurs de vos entreprises');
    }

    await this.clientUsersRepository.remove(linksToRemove);

    // 6️⃣ Si l'utilisateur n'a plus aucune affiliation, supprimer également le User
    const remainingLinks = await this.clientUsersRepository.find({
      where: { user: { id: userIdToDelete } }
    });

    if (remainingLinks.length === 0) {
      await this.usersRepository.delete(userIdToDelete);
      console.log(`✅ Utilisateur ${userIdToDelete} supprimé définitivement (plus aucune affiliation)`);
    } else {
      console.log(`✅ Utilisateur ${userIdToDelete} détaché de ${linksToRemove.length} entreprise(s), ${remainingLinks.length} affiliation(s) restante(s)`);
    }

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
    
    // 1️⃣ Récupérer toutes les entreprises où l'utilisateur est Admin
    const adminLinks = await this.clientUsersRepository.find({
      where: { user: { id: adminUserId } },
      relations: ['client']
    });

    if (adminLinks.length === 0) {
      console.error(`❌ [CLIENT SERVICE] Admin avec userId ${adminUserId} non trouvé dans ClientUser`);
      throw new NotFoundException('Admin non trouvé ou non lié à un client');
    }

    const adminClientIds = adminLinks
      .filter(link => link.role === 'Admin')
      .map(link => link.client.id);

    if (adminClientIds.length === 0) {
      throw new ForbiddenException('Seuls les administrateurs peuvent lister les utilisateurs');
    }

    console.log(`✅ [CLIENT SERVICE] Admin ${adminUserId} admin des clients:`, adminClientIds);

    // 2️⃣ Récupérer tous les utilisateurs de ces Clients
    const clientUsers = await this.clientUsersRepository.find({
      where: { client: { id: In(adminClientIds) } },
      relations: ['user', 'client'],
      order: { created_at: 'DESC' }
    });

    console.log(`✅ [CLIENT SERVICE] ${clientUsers.length} liaison(s) utilisateur/client trouvée(s) pour les clients`, adminClientIds);

    // 3️⃣ Dédoublonner par utilisateur et choisir un rôle représentatif (Admin prioritaire)
    const userMap = new Map<number, {
      id: number;
      prenom: string;
      nom: string;
      email: string;
      role: string;
      actif: boolean;
      createdAt: string | null;
    }>();

    for (const cu of clientUsers) {
      const existing = userMap.get(cu.user.id);
      const createdAt = cu.created_at ? new Date(cu.created_at).toISOString() : null;

      if (!existing) {
        userMap.set(cu.user.id, {
          id: cu.user.id,
          prenom: cu.user.prenom,
          nom: cu.user.nom,
          email: cu.user.email,
          role: cu.role,
          actif: cu.user.actif,
          createdAt,
        });
      } else {
        // Si l'utilisateur a plusieurs rôles sur différentes entreprises, garder 'Admin' en priorité
        const newRole = cu.role === 'Admin' || existing.role !== 'Admin' ? cu.role : existing.role;
        userMap.set(cu.user.id, {
          ...existing,
          role: newRole,
          createdAt: existing.createdAt || createdAt,
        });
      }
    }

    const formattedUsers = Array.from(userMap.values());
    console.log(`✅ [CLIENT SERVICE] Utilisateurs formatés (dédoublonnés):`, formattedUsers);
    return formattedUsers;
  }

  /**
   * 🆕 Ajouter un utilisateur existant à une entreprise (par un Admin)
   */
  async addUserToClient(adminUserId: number, clientId: number, userId: number, role: 'Admin' | 'Utilisateur' = 'Utilisateur') {
    console.log(`➕ Admin ${adminUserId} essaie d'ajouter l'utilisateur ${userId} au client ${clientId}`);

    // 1️⃣ Vérifier que l'admin a accès au client
    const adminLink = await this.clientUsersRepository.findOne({
      where: { 
        user: { id: adminUserId },
        client: { id: clientId }
      },
      relations: ['client', 'user']
    });

    if (!adminLink) {
      throw new ForbiddenException('Vous n\'avez pas accès à cette entreprise');
    }

    if (adminLink.role !== 'Admin') {
      throw new ForbiddenException('Seul un Admin peut ajouter des utilisateurs à une entreprise');
    }

    // 2️⃣ Vérifier que l'utilisateur existe
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // 3️⃣ Vérifier que l'utilisateur n'est pas déjà lié à ce client
    const existingLink = await this.clientUsersRepository.findOne({
      where: {
        user: { id: userId },
        client: { id: clientId }
      }
    });

    if (existingLink) {
      throw new ConflictException('Cet utilisateur est déjà affilié à cette entreprise');
    }

    // 4️⃣ Créer la liaison
    const newLink = this.clientUsersRepository.create({
      client: adminLink.client,
      user: user,
      role: role
    });
    await this.clientUsersRepository.save(newLink);

    console.log(`✅ Utilisateur ${userId} ajouté au client ${clientId} avec le rôle ${role}`);

    return {
      message: 'Utilisateur ajouté à l\'entreprise avec succès',
      userId: user.id,
      clientId: clientId,
      role: role
    };
  }

  /**
   * 🆕 Retirer un utilisateur d'une entreprise (par un Admin)
   */
  /**
   * Supprimer l'affiliation d'un utilisateur à une entreprise (désaffilier l'entreprise)
   * L'utilisateur doit être Admin de cette entreprise
   */
  async removeClientAffiliation(userId: number, clientId: number) {
    console.log(`🗑️ Utilisateur ${userId} essaie de supprimer son affiliation à l'entreprise ${clientId}`);

    // 1️⃣ Vérifier que l'utilisateur existe
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // 2️⃣ Vérifier que l'entreprise existe
    const client = await this.clientsRepository.findOne({ where: { id: clientId } });
    if (!client) {
      throw new NotFoundException('Entreprise non trouvée');
    }

    // 3️⃣ Vérifier que l'utilisateur est Admin de cette entreprise
    const userLink = await this.clientUsersRepository.findOne({
      where: {
        user: { id: userId },
        client: { id: clientId },
        role: 'Admin'
      },
      relations: ['user', 'client']
    });

    if (!userLink) {
      throw new ForbiddenException('Vous devez être administrateur de cette entreprise pour la supprimer');
    }

    // 4️⃣ Vérifier s'il y a d'autres utilisateurs liés à cette entreprise
    const otherLinks = await this.clientUsersRepository.find({
      where: { client: { id: clientId } },
      relations: ['user']
    });

    const otherUsersCount = otherLinks.filter(link => link.user.id !== userId).length;

    // 5️⃣ Si c'est le dernier utilisateur, on peut supprimer l'entreprise complètement
    // Sinon, on supprime seulement le lien de l'utilisateur
    if (otherUsersCount === 0) {
      // Supprimer toutes les liaisons restantes
      await this.clientUsersRepository.remove(userLink);
      
      // Supprimer l'entreprise
      await this.clientsRepository.remove(client);
      console.log(`✅ Entreprise ${clientId} supprimée complètement (dernier utilisateur)`);
      
      return {
        message: 'Entreprise supprimée avec succès',
        deleted: true
      };
    } else {
      // Supprimer seulement le lien de l'utilisateur
      await this.clientUsersRepository.remove(userLink);
      console.log(`✅ Utilisateur ${userId} désaffilié de l'entreprise ${clientId} (${otherUsersCount} autre(s) utilisateur(s) restant(s))`);
      
      return {
        message: 'Affiliation supprimée avec succès',
        deleted: false,
        remainingUsers: otherUsersCount
      };
    }
  }

  async removeUserFromClient(adminUserId: number, clientId: number, userId: number) {
    console.log(`➖ Admin ${adminUserId} essaie de retirer l'utilisateur ${userId} du client ${clientId}`);

    // 1️⃣ Vérifier que l'admin a accès au client
    const adminLink = await this.clientUsersRepository.findOne({
      where: { 
        user: { id: adminUserId },
        client: { id: clientId }
      },
      relations: ['client']
    });

    if (!adminLink || adminLink.role !== 'Admin') {
      throw new ForbiddenException('Seul un Admin peut retirer des utilisateurs d\'une entreprise');
    }

    // 2️⃣ Trouver la liaison à supprimer
    const userLink = await this.clientUsersRepository.findOne({
      where: {
        user: { id: userId },
        client: { id: clientId }
      },
      relations: ['user', 'client']
    });

    if (!userLink) {
      throw new NotFoundException('Cet utilisateur n\'est pas affilié à cette entreprise');
    }

    // 3️⃣ Empêcher de retirer un autre admin (sauf si c'est le dernier admin)
    if (userLink.role === 'Admin') {
      // Vérifier s'il y a d'autres admins
      const otherAdmins = await this.clientUsersRepository.find({
        where: {
          client: { id: clientId },
          role: 'Admin'
        }
      });

      if (otherAdmins.length <= 1) {
        throw new ForbiddenException('Impossible de retirer le dernier administrateur de l\'entreprise');
      }
    }

    // 4️⃣ Empêcher un admin de se retirer lui-même
    if (adminUserId === userId) {
      throw new ForbiddenException('Vous ne pouvez pas vous retirer vous-même de l\'entreprise');
    }

    // 5️⃣ Supprimer la liaison
    await this.clientUsersRepository.remove(userLink);

    console.log(`✅ Utilisateur ${userId} retiré du client ${clientId}`);

    return {
      message: 'Utilisateur retiré de l\'entreprise avec succès',
      userId: userId,
      clientId: clientId
    };
  }

  /**
   * 🆕 Récupérer toutes les entreprises d'un utilisateur
   */
  async getUserClients(userId: number) {
    const clientUsers = await this.clientUsersRepository.find({
      where: { user: { id: userId } },
      relations: ['client'],
      order: { created_at: 'ASC' }
    });

    return clientUsers.map(cu => ({
      id: cu.client.id,
      nom: cu.client.nom,
      email: cu.client.email,
      siret: cu.client.siret,
      raison_sociale: cu.client.raison_sociale,
      role: cu.role,
      createdAt: cu.created_at ? new Date(cu.created_at).toISOString() : null
    }));
  }

  /**
   * 🆕 Récupérer toutes les entreprises d'un utilisateur spécifique (pour un Admin)
   */
  async getUserClientsForAdmin(adminUserId: number, targetUserId: number) {
    // Vérifier que l'admin est bien admin d'au moins une entreprise
    const adminLinks = await this.clientUsersRepository.find({
      where: { user: { id: adminUserId } },
      relations: ['client']
    });

    const adminClientIds = adminLinks
      .filter(link => link.role === 'Admin')
      .map(link => link.client.id);

    if (adminClientIds.length === 0) {
      throw new ForbiddenException('Seul un Admin peut consulter les entreprises d\'un utilisateur');
    }

    // Vérifier que l'utilisateur cible existe
    const targetUser = await this.usersRepository.findOne({ where: { id: targetUserId } });
    if (!targetUser) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // Récupérer les entreprises de l'utilisateur cible limitées à celles de l'admin
    const clientUsers = await this.clientUsersRepository.find({
      where: {
        user: { id: targetUserId },
        client: { id: In(adminClientIds) }
      },
      relations: ['client'],
      order: { created_at: 'ASC' }
    });

    return clientUsers.map(cu => ({
      id: cu.client.id,
      nom: cu.client.nom,
      email: cu.client.email,
      siret: cu.client.siret,
      raison_sociale: cu.client.raison_sociale,
      role: cu.role,
      createdAt: cu.created_at ? new Date(cu.created_at).toISOString() : null
    }));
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

  /**
   * Récupérer une entreprise par ID (avec vérification d'accès)
   */
  async findOne(clientId: number, userId: number): Promise<Client> {
    // Vérifier que l'utilisateur a accès à cette entreprise
    const clientUser = await this.clientUsersRepository.findOne({
      where: {
        client: { id: clientId },
        user: { id: userId }
      },
      relations: ['client']
    });

    if (!clientUser) {
      throw new NotFoundException('Entreprise non trouvée ou accès non autorisé');
    }

    // Retourner le client sans les relations pour éviter les problèmes de sérialisation
    const client = clientUser.client;
    
    // Créer un objet propre sans les relations circulaires
    return {
      id: client.id,
      nom: client.nom,
      email: client.email,
      editeur_facture: client.editeur_facture,
      siret: client.siret,
      raison_sociale: client.raison_sociale,
      adresse_ligne1: client.adresse_ligne1,
      adresse_ligne2: client.adresse_ligne2,
      code_postal: client.code_postal,
      ville: client.ville,
      pays: client.pays,
      commentaire: client.commentaire,
      iban: client.iban,
      bic: client.bic,
      created_at: client.created_at,
      updated_at: client.updated_at,
    } as Client;
  }

  /**
   * Mettre à jour une entreprise (admin uniquement)
   */
  async update(clientId: number, userId: number, updateClientDto: UpdateClientDto): Promise<Client> {
    // Vérifier que l'utilisateur est admin de cette entreprise
    const clientUser = await this.clientUsersRepository.findOne({
      where: {
        client: { id: clientId },
        user: { id: userId }
      },
      relations: ['client']
    });

    if (!clientUser) {
      throw new NotFoundException('Entreprise non trouvée ou accès non autorisé');
    }

    if (clientUser.role !== 'Admin') {
      throw new ForbiddenException('Seuls les administrateurs peuvent modifier les informations de l\'entreprise');
    }

    const client = clientUser.client;

    // Mettre à jour uniquement les champs fournis
    if (updateClientDto.nom !== undefined) client.nom = updateClientDto.nom;
    if (updateClientDto.email !== undefined) client.email = updateClientDto.email;
    if (updateClientDto.editeur_facture !== undefined) client.editeur_facture = updateClientDto.editeur_facture;
    if (updateClientDto.siret !== undefined) client.siret = updateClientDto.siret;
    if (updateClientDto.raison_sociale !== undefined) client.raison_sociale = updateClientDto.raison_sociale;
    if (updateClientDto.adresse_ligne1 !== undefined) client.adresse_ligne1 = updateClientDto.adresse_ligne1;
    if (updateClientDto.adresse_ligne2 !== undefined) client.adresse_ligne2 = updateClientDto.adresse_ligne2;
    if (updateClientDto.code_postal !== undefined) client.code_postal = updateClientDto.code_postal;
    if (updateClientDto.ville !== undefined) client.ville = updateClientDto.ville;
    if (updateClientDto.pays !== undefined) client.pays = updateClientDto.pays;
    if (updateClientDto.commentaire !== undefined) client.commentaire = updateClientDto.commentaire;
    if (updateClientDto.iban !== undefined) client.iban = updateClientDto.iban;
    if (updateClientDto.bic !== undefined) client.bic = updateClientDto.bic;

    await this.clientsRepository.save(client);

    return client;
  }

  /**
   * Créer une entreprise supplémentaire pour un utilisateur existant
   */
  async createAdditionalCompany(userId: number, createAdditionalClientDto: CreateAdditionalClientDto) {
    console.log(`➕ Utilisateur ${userId} crée une nouvelle entreprise`);

    // 1️⃣ Vérifier que l'utilisateur existe
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // 2️⃣ Créer le nouveau Client
    const client = this.clientsRepository.create({
      nom: createAdditionalClientDto.nom,
      email: createAdditionalClientDto.email || user.email,
      editeur_facture: createAdditionalClientDto.editeur_facture ?? true,
      siret: createAdditionalClientDto.siret || null,
      raison_sociale: createAdditionalClientDto.raison_sociale || null,
      adresse_ligne1: createAdditionalClientDto.adresse_ligne1 || null,
      adresse_ligne2: createAdditionalClientDto.adresse_ligne2 || null,
      code_postal: createAdditionalClientDto.code_postal || null,
      ville: createAdditionalClientDto.ville || null,
      pays: createAdditionalClientDto.pays || 'France',
      commentaire: createAdditionalClientDto.commentaire || null,
      iban: createAdditionalClientDto.iban || null,
      bic: createAdditionalClientDto.bic || null,
    });
    const savedClient = await this.clientsRepository.save(client);

    // 3️⃣ Créer la liaison ClientUser avec rôle Admin
    const clientUser = this.clientUsersRepository.create({
      client: savedClient,
      user: user,
      role: 'Admin',
    });
    await this.clientUsersRepository.save(clientUser);

    console.log(`✅ Entreprise ${savedClient.nom} créée pour l'utilisateur ${user.email}`);

    return {
      id: savedClient.id,
      nom: savedClient.nom,
      email: savedClient.email,
      message: 'Entreprise créée avec succès'
    };
  }

  /**
   * Mettre à jour un utilisateur (par un Admin)
   */
  async updateSubUser(adminUserId: number, userId: number, updateSubUserDto: UpdateSubUserDto) {
    console.log(`✏️ Admin ${adminUserId} essaie de modifier l'utilisateur ${userId}`);

    // 1️⃣ Vérifier que l'admin existe et a accès
    const adminLinks = await this.clientUsersRepository.find({
      where: { user: { id: adminUserId } },
      relations: ['client']
    });

    if (adminLinks.length === 0) {
      throw new NotFoundException('Admin non trouvé');
    }

    const isAdmin = adminLinks.some(link => link.role === 'Admin');
    if (!isAdmin) {
      throw new ForbiddenException('Seul un Admin peut modifier des utilisateurs');
    }

    // 2️⃣ Vérifier que l'utilisateur existe
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // 3️⃣ Vérifier que l'utilisateur appartient à au moins une entreprise de l'admin
    const userLinks = await this.clientUsersRepository.find({
      where: { user: { id: userId } },
      relations: ['client']
    });

    const adminClientIds = adminLinks.filter(link => link.role === 'Admin').map(link => link.client.id);
    const userClientIds = userLinks.map(link => link.client.id);
    const hasAccess = userClientIds.some(id => adminClientIds.includes(id));

    if (!hasAccess) {
      throw new ForbiddenException('Vous ne pouvez modifier que les utilisateurs de vos entreprises');
    }

    // 4️⃣ Vérifier que le nouvel email n'est pas déjà utilisé (si modifié)
    if (updateSubUserDto.email && updateSubUserDto.email !== user.email) {
      const existingUser = await this.usersRepository.findOne({
        where: { email: updateSubUserDto.email }
      });
      if (existingUser && existingUser.id !== userId) {
        throw new ConflictException('Cet email est déjà utilisé par un autre utilisateur');
      }
    }

    // 5️⃣ Mettre à jour les champs
    if (updateSubUserDto.prenom !== undefined) user.prenom = updateSubUserDto.prenom;
    if (updateSubUserDto.nom !== undefined) user.nom = updateSubUserDto.nom;
    if (updateSubUserDto.email !== undefined) user.email = updateSubUserDto.email;

    await this.usersRepository.save(user);

    console.log(`✅ Utilisateur ${userId} modifié avec succès`);

    return {
      id: user.id,
      prenom: user.prenom,
      nom: user.nom,
      email: user.email,
      message: 'Utilisateur modifié avec succès'
    };
  }
}