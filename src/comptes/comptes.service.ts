import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Compte } from '../entities/Compte';
import { Client } from '../entities/Client';
import { ContactCompte } from '../entities/ContactCompte';
import { Facture } from '../entities/Facture';
import { CreateCompteDto } from '../dto/create-compte.dto';
import { UpdateCompteDto } from '../dto/update-compte.dto';

@Injectable()
export class ComptesService {
  constructor(
    @InjectRepository(Compte)
    private readonly compteRepository: Repository<Compte>,
    @InjectRepository(Client)
    private readonly clientRepository: Repository<Client>,
    @InjectRepository(ContactCompte)
    private readonly contactCompteRepository: Repository<ContactCompte>,
    @InjectRepository(Facture)
    private readonly factureRepository: Repository<Facture>,
  ) {}

  async findAll(
    clientId: number,
    page = 1,
    limit = 10,
    search?: string,
    ville?: string,
    actif?: boolean,
  ) {
    // ✅ Si recherche, utiliser QueryBuilder pour chercher dans plusieurs champs
    if (search) {
      const searchTerm = `%${search}%`;
      const queryBuilder = this.compteRepository
        .createQueryBuilder('compte')
        .leftJoinAndSelect('compte.client', 'client')
        .where('client.id = :clientId', { clientId });

      // Rechercher dans siret, raison_sociale et destinataire_facture
      queryBuilder.andWhere(
        '(compte.siret LIKE :search OR compte.raison_sociale LIKE :search OR compte.destinataire_facture LIKE :search)',
        { search: searchTerm }
      );

      if (actif !== undefined) {
        queryBuilder.andWhere('compte.actif = :actif', { actif });
      }

      if (ville) {
        queryBuilder.andWhere('compte.ville LIKE :ville', { ville: `%${ville}%` });
      }

      const [data, total] = await queryBuilder
        .skip((page - 1) * limit)
        .take(limit)
        .orderBy('compte.created_at', 'DESC')
        .getManyAndCount();

      console.log(`[COMPTES SERVICE] Recherche "${search}" - ${total} résultat(s) trouvé(s)`);

      return {
        data,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }

    // Sans recherche, utiliser la méthode standard
    const where: any = { client: { id: clientId } };

    if (actif !== undefined) {
      where.actif = actif;
    }

    if (ville) {
      where.ville = Like(`%${ville}%`);
    }

    const [data, total] = await this.compteRepository.findAndCount({
      where,
      relations: ['client'],
      skip: (page - 1) * limit,
      take: limit,
      order: { created_at: 'DESC' },
    });

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number, clientId: number) {
    const compte = await this.compteRepository.findOne({
      where: { id, client: { id: clientId } },
      relations: ['client', 'contacts', 'factures'],
      order: {
        contacts: { created_at: 'DESC' as any },
        factures: { date_emission: 'DESC' as any },
      },
    });

    if (!compte) {
      throw new NotFoundException(`Compte with ID ${id} not found`);
    }

    return compte;
  }

  async create(createCompteDto: CreateCompteDto) {
    console.log('🔍 [ComptesService] Création compte avec DTO:', JSON.stringify(createCompteDto, null, 2));
    console.log('🔍 [ComptesService] Recherche client ID:', createCompteDto.clientId);
    
    const client = await this.clientRepository.findOne({
      where: { id: createCompteDto.clientId },
    });

    if (!client) {
      console.error(`❌ [ComptesService] Client avec ID ${createCompteDto.clientId} non trouvé`);
      throw new BadRequestException(`Client with ID ${createCompteDto.clientId} not found`);
    }

    console.log('✅ [ComptesService] Client trouvé:', client.id, client.nom);

    const compte = this.compteRepository.create({
      ...createCompteDto,
      client,
    });

    console.log('💾 [ComptesService] Sauvegarde du compte...');
    const saved = await this.compteRepository.save(compte);
    console.log('✅ [ComptesService] Compte sauvegardé avec ID:', saved.id);
    
    return saved;
  }

  async update(id: number, clientId: number, updateCompteDto: UpdateCompteDto) {
    const compte = await this.findOne(id, clientId);

    Object.assign(compte, updateCompteDto);

    return this.compteRepository.save(compte);
  }

  async toggleActif(id: number, clientId: number) {
    const compte = await this.findOne(id, clientId);
    compte.actif = !compte.actif;
    return this.compteRepository.save(compte);
  }

  async remove(id: number, clientId: number) {
    const compte = await this.findOne(id, clientId);
    await this.compteRepository.remove(compte);
    return { message: `Compte with ID ${id} has been deleted` };
  }

  async getContacts(compteId: number, clientId: number) {
    const compte = await this.compteRepository.findOne({
      where: { id: compteId, client: { id: clientId } },
      relations: ['contacts'],
    });

    if (!compte) {
      throw new NotFoundException(`Compte with ID ${compteId} not found`);
    }

    return compte.contacts;
  }

  async addContact(
    compteId: number,
    clientId: number,
    contactData: { nom: string; email: string; telephone: string },
  ) {
    const compte = await this.compteRepository.findOne({
      where: { id: compteId, client: { id: clientId } },
    });

    if (!compte) {
      throw new NotFoundException(`Compte with ID ${compteId} not found`);
    }

    const contact = this.contactCompteRepository.create({
      ...contactData,
      compte,
    });

    return this.contactCompteRepository.save(contact);
  }

  async updateContact(
    compteId: number,
    contactId: number,
    clientId: number,
    contactData: { nom?: string; email?: string; telephone?: string },
  ) {
    const compte = await this.compteRepository.findOne({
      where: { id: compteId, client: { id: clientId } },
    });

    if (!compte) {
      throw new NotFoundException(`Compte with ID ${compteId} not found`);
    }

    const contact = await this.contactCompteRepository.findOne({
      where: { id: contactId, compte: { id: compteId } },
    });

    if (!contact) {
      throw new NotFoundException(`Contact with ID ${contactId} not found`);
    }

    Object.assign(contact, contactData);
    return this.contactCompteRepository.save(contact);
  }

  async deleteContact(compteId: number, contactId: number, clientId: number) {
    const compte = await this.compteRepository.findOne({
      where: { id: compteId, client: { id: clientId } },
    });

    if (!compte) {
      throw new NotFoundException(`Compte with ID ${compteId} not found`);
    }

    const contact = await this.contactCompteRepository.findOne({
      where: { id: contactId, compte: { id: compteId } },
    });

    if (!contact) {
      throw new NotFoundException(`Contact with ID ${contactId} not found`);
    }

    await this.contactCompteRepository.remove(contact);
    return { message: `Contact with ID ${contactId} has been deleted` };
  }

  async getFactures(compteId: number, clientId: number) {
    const compte = await this.compteRepository.findOne({
      where: { id: compteId, client: { id: clientId } },
      relations: ['factures'],
    });

    if (!compte) {
      throw new NotFoundException(`Compte with ID ${compteId} not found`);
    }

    return compte.factures;
  }
}
