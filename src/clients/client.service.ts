import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Client } from '../entities/Client';
import { User } from '../entities/User';
import { ClientUser } from '../entities/ClientUser';
import { CreateClientDto } from '../dto/create-client.dto';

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
      email: createClientDto.clientEmail ?? createClientDto.userEmail, // fallback si pas fourni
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
