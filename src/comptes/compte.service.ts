import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Compte } from '../entities/Compte';
import { Client } from '../entities/Client';
import { CreateCompteDto } from '../dto/create-compte.dto';

@Injectable()
export class CompteService {
  constructor(
    @InjectRepository(Compte)
    private readonly compteRepo: Repository<Compte>,
    @InjectRepository(Client)
    private readonly clientRepo: Repository<Client>,
  ) {}

  async findAll(): Promise<Compte[]> {
    return this.compteRepo.find({ relations: ['client'] });
  }

  async findBySiret(siret: string): Promise<Compte | null> {
    if (!siret) {
      console.log('[COMPTE SERVICE] findBySiret: SIRET vide');
      return null;
    }
    console.log('[COMPTE SERVICE] Recherche compte avec SIRET:', siret);
    const found = await this.compteRepo.findOne({ where: { siret } });
    console.log('[COMPTE SERVICE] Résultat recherche:', found ? `Compte trouvé (ID: ${found.id})` : 'Aucun compte trouvé');
    if (found) {
      console.log('[COMPTE SERVICE] Détails compte:', {
        id: found.id,
        siret: found.siret,
        destinataire_facture: found.destinataire_facture,
        raison_sociale: found.raison_sociale
      });
    }
    return found || null;
  }

  async search(query: string): Promise<Compte[]> {
    if (!query || query.length < 2) return [];
    const searchTerm = `%${query}%`;
    return this.compteRepo
      .createQueryBuilder('compte')
      .where('compte.siret LIKE :search', { search: searchTerm })
      .orWhere('compte.raison_sociale LIKE :search', { search: searchTerm })
      .orWhere('compte.destinataire_facture LIKE :search', { search: searchTerm })
      .limit(10)
      .getMany();
  }

  async create(createDto: CreateCompteDto): Promise<Compte> {
    // Ensure client exists
    const client = await this.clientRepo.findOne({ where: { id: createDto.clientId } });
    if (!client) throw new BadRequestException(`Client with ID ${createDto.clientId} not found`);

    // Prevent duplicate siret for same client
    if (createDto.siret) {
      const existing = await this.compteRepo.findOne({ where: { siret: createDto.siret } });
      if (existing) {
        // return existing instead of throwing to be idempotent for frontend operations
        return existing;
      }
    }

    const compteData: Partial<Compte> = {
      client: client as any,
      destinataire_facture: createDto.destinataire_facture,
      siret: createDto.siret,
      raison_sociale: createDto.raison_sociale,
      adresse_ligne1: createDto.adresse_ligne1,
      // use undefined instead of null for optional strings to satisfy typings
      adresse_ligne2: createDto.adresse_ligne2 ?? undefined,
      code_postal: createDto.code_postal,
      ville: createDto.ville,
      pays: createDto.pays || 'France',
      commentaire: createDto.commentaire ?? undefined,
      actif: createDto.actif !== undefined ? createDto.actif : true,
    };

    const compte = this.compteRepo.create(compteData as any);
    return this.compteRepo.save(compte as any);
  }
}
