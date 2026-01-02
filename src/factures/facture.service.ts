import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Facture } from '../entities/Facture';
import { Client } from '../entities/Client';
import { Compte } from '../entities/Compte';
import { CreateFactureDto } from '../dto/create-facture.dto';

@Injectable()
export class FactureService {
  constructor(
    @InjectRepository(Facture)
    private readonly factureRepo: Repository<Facture>,
    @InjectRepository(Client)
    private readonly clientRepo: Repository<Client>,
    @InjectRepository(Compte)
    private readonly compteRepo: Repository<Compte>,
  ) {}

  async create(createDto: CreateFactureDto) {
    // ✅ Vérifier que le client existe
    const client = await this.clientRepo.findOne({ where: { id: createDto.clientId } });
    if (!client) {
      throw new BadRequestException(`Client with ID ${createDto.clientId} not found`);
    }

    // ✅ Créer la facture avec les relations mappées
    const facture = this.factureRepo.create({
      numero_facture: createDto.numero_facture,
      type: createDto.type,
      date_emission: new Date(createDto.date_emission),
      total_ht: createDto.total_ht.toString(),
      total_tva: createDto.total_tva.toString(),
      total_ttc: createDto.total_ttc.toString(),
      devise: createDto.devise,
      client: client, // ✅ Assigner l'objet Client
      etat: 'brouillon', // ✅ État par défaut
      paid_status: 'non_paye', // ✅ Statut de paiement par défaut
    });

    // ✅ Si compteId est fourni, charger le compte
    if (createDto.compteId) {
      const compte = await this.compteRepo.findOne({ where: { id: createDto.compteId } });
      if (!compte) {
        throw new BadRequestException(`Compte with ID ${createDto.compteId} not found`);
      }
      facture.compte = compte;
    }

    return this.factureRepo.save(facture);
  }

  findAll() {
    return this.factureRepo.find({
      relations: ['client', 'compte', 'factureArticles'],
    });
  }

  async findOne(id: number) {
    const facture = await this.factureRepo.findOne({
      where: { id },
      relations: ['client', 'compte', 'factureArticles', 'factureArticles.article'],
    });
    if (!facture) {
      throw new BadRequestException(`Facture with ID ${id} not found`);
    }
    return facture;
  }
}
