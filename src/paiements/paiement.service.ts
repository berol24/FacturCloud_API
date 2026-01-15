import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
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

  /**
   * Calcule le montant total payé pour une facture
   */
  private async calculateTotalPaid(factureId: number): Promise<number> {
    const paiements = await this.paiementRepo.find({
      where: { facture: { id: factureId } },
    });
    
    if (!paiements || !Array.isArray(paiements)) {
      return 0;
    }
    
    return paiements.reduce((total, paiement) => {
      return total + parseFloat(paiement.montant);
    }, 0);
  }

  /**
   * Met à jour l'état de paiement de la facture en fonction du montant payé
   */
  private async updateFacturePaymentStatus(factureId: number): Promise<void> {
    const facture = await this.factureRepo.findOne({ 
      where: { id: factureId },
      relations: ['paiements']
    });
    
    if (!facture) {
      throw new NotFoundException(`Facture with ID ${factureId} not found`);
    }

    const totalTTC = parseFloat(facture.total_ttc);
    const totalPaid = await this.calculateTotalPaid(factureId);
    const montantRestant = totalTTC - totalPaid;

    // Déterminer le statut de paiement
    let paidStatus: 'non_paye' | 'partiellement_paye' | 'paye';
    let paidDate: Date | null = null;

    if (totalPaid <= 0) {
      paidStatus = 'non_paye';
      paidDate = null;
    } else if (totalPaid >= totalTTC) {
      paidStatus = 'paye';
      // Utiliser la date du dernier paiement comme date de paiement complet
      if (facture.paiements && facture.paiements.length > 0) {
        const lastPaiement = facture.paiements.sort((a, b) => 
          new Date(b.date).getTime() - new Date(a.date).getTime()
        )[0];
        paidDate = lastPaiement.date;
      } else {
        paidDate = new Date();
      }
    } else {
      paidStatus = 'partiellement_paye';
      paidDate = null;
    }

    // Mettre à jour la facture
    facture.paid_status = paidStatus;
    facture.paid_date = paidDate as Date | null;
    await this.factureRepo.save(facture);

    console.log(`[PAIEMENT] Facture ${factureId}: Total TTC=${totalTTC}, Payé=${totalPaid}, Restant=${montantRestant}, Statut=${paidStatus}`);
  }

  /**
   * Crée un nouveau paiement et met à jour automatiquement l'état de la facture
   */
  async create(createDto: CreatePaiementDto) {
    // Vérifier que la facture existe
    const facture = await this.factureRepo.findOne({ 
      where: { id: createDto.factureId },
      relations: ['paiements']
    });
    
    if (!facture) {
      throw new BadRequestException(`Facture with ID ${createDto.factureId} not found`);
    }

    const totalTTC = parseFloat(facture.total_ttc);
    // Utiliser facture.paiements si disponible et valide, sinon calculer
    let totalPaid = 0;
    if (facture.paiements && Array.isArray(facture.paiements) && facture.paiements.length > 0) {
      totalPaid = facture.paiements.reduce((sum, p) => sum + parseFloat(p.montant), 0);
    } else {
      totalPaid = await this.calculateTotalPaid(createDto.factureId);
    }
    const montantRestant = totalTTC - totalPaid;

    // Vérifier que le montant du paiement ne dépasse pas le montant restant
    if (createDto.montant > montantRestant) {
      throw new BadRequestException(
        `Le montant du paiement (${createDto.montant}€) dépasse le montant restant à payer (${montantRestant.toFixed(2)}€)`
      );
    }

    // Créer le paiement
    const paiement = this.paiementRepo.create({
      facture: facture,
      date: new Date(createDto.date),
      moyen: createDto.moyen,
      montant: createDto.montant.toString(),
      reference: createDto.reference,
    });

    const savedPaiement = await this.paiementRepo.save(paiement);

    // Mettre à jour automatiquement l'état de paiement de la facture
    await this.updateFacturePaymentStatus(createDto.factureId);

    return savedPaiement;
  }

  /**
   * Met à jour manuellement l'état de paiement d'une facture
   */
  async updatePaymentStatus(factureId: number, paidStatus: 'non_paye' | 'partiellement_paye' | 'paye', paidDate?: Date) {
    const facture = await this.factureRepo.findOne({ where: { id: factureId } });
    
    if (!facture) {
      throw new NotFoundException(`Facture with ID ${factureId} not found`);
    }

    facture.paid_status = paidStatus;
    facture.paid_date = (paidDate || (paidStatus === 'paye' ? new Date() : null)) as Date | null;
    
    return await this.factureRepo.save(facture);
  }

  /**
   * Récupère les informations de paiement d'une facture (total payé, montant restant, etc.)
   */
  async getPaymentInfo(factureId: number) {
    const facture = await this.factureRepo.findOne({ 
      where: { id: factureId },
      relations: ['paiements']
    });
    
    if (!facture) {
      throw new NotFoundException(`Facture with ID ${factureId} not found`);
    }

    const totalTTC = parseFloat(facture.total_ttc);
    const totalPaid = await this.calculateTotalPaid(factureId);
    const montantRestant = totalTTC - totalPaid;

    return {
      factureId: facture.id,
      numero_facture: facture.numero_facture,
      total_ttc: totalTTC,
      total_paye: totalPaid,
      montant_restant: montantRestant,
      paid_status: facture.paid_status,
      paid_date: facture.paid_date,
      paiements: facture.paiements || [],
    };
  }

  findAll() {
    return this.paiementRepo.find({
      relations: ['facture'],
      order: { date: 'DESC' },
    });
  }

  findByFactureId(factureId: number) {
    return this.paiementRepo.find({
      where: { facture: { id: factureId } },
      relations: ['facture'],
      order: { date: 'DESC' },
    });
  }

  /**
   * Supprime un paiement et met à jour l'état de la facture
   */
  async remove(id: number) {
    const paiement = await this.paiementRepo.findOne({ 
      where: { id },
      relations: ['facture']
    });
    
    if (!paiement) {
      throw new NotFoundException(`Paiement with ID ${id} not found`);
    }

    const factureId = paiement.facture.id;
    await this.paiementRepo.remove(paiement);

    // Mettre à jour l'état de paiement de la facture après suppression
    await this.updateFacturePaymentStatus(factureId);

    return { message: 'Paiement supprimé avec succès' };
  }
}
