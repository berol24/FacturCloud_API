import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Paiement } from '../entities/Paiement';
import { Facture } from '../entities/Facture';
import { CreatePaiementDto } from '../dto/create-paiement.dto';

@Injectable()
export class PaiementService {
  constructor(
    @InjectRepository(Paiement)
    private readonly paiementRepo: Repository<Paiement>,
    @InjectRepository(Facture)
    private readonly factureRepo: Repository<Facture>,
  ) {}

  async create(createDto: CreatePaiementDto) {
    // ✅ Vérifier que la facture existe
    const facture = await this.factureRepo.findOne({ where: { id: createDto.factureId } });
    if (!facture) {
      throw new BadRequestException(`Facture with ID ${createDto.factureId} not found`);
    }

    // ✅ Créer le paiement avec la relation mappée
    const paiement = this.paiementRepo.create({
      facture: facture, // ✅ Mapper factureId vers facture
      date: new Date(createDto.date),
      moyen: createDto.moyen,
      montant: createDto.montant.toString(),
      reference: createDto.reference,
    });

    return this.paiementRepo.save(paiement);
  }

  findAll() {
    return this.paiementRepo.find({
      relations: ['facture'],
    });
  }

  findByFactureId(factureId: number) {
    return this.paiementRepo.find({
      where: { facture: { id: factureId } },
      relations: ['facture'],
    });
  }
}
