import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Facture } from '../entities/Facture';
import { Client } from '../entities/Client';
import { Compte } from '../entities/Compte';
import { FactureArticle } from '../entities/FactureArticle';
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
    @InjectRepository(FactureArticle)
    private readonly factureArticleRepo: Repository<FactureArticle>,
  ) {}

  async create(createDto: CreateFactureDto) {
    // ✅ Vérifier que le client existe
    const client = await this.clientRepo.findOne({ where: { id: createDto.clientId } });
    if (!client) {
      throw new BadRequestException(`Client with ID ${createDto.clientId} not found`);
    }

    // ✅ Mettre à jour les informations client si fournies
    // ⚠️ Ne pas mettre à jour si les données viennent d'un autre client (évite les erreurs de duplication)
    if (createDto.client) {
      // Vérifier si l'email appartient à un autre client
      let shouldUpdateClient = true;
      if (createDto.client.email && createDto.client.email !== client.email) {
        const existingClientWithEmail = await this.clientRepo.findOne({ 
          where: { email: createDto.client.email } 
        });
        if (existingClientWithEmail && existingClientWithEmail.id !== client.id) {
          // L'email appartient à un autre client, ne pas mettre à jour
          console.log(`[FACTURE SERVICE] ⚠️ Email ${createDto.client.email} appartient à un autre client, mise à jour ignorée`);
          shouldUpdateClient = false;
        }
      }
      
      // Vérifier si le SIRET appartient à un autre client
      if (shouldUpdateClient && createDto.client.siret && createDto.client.siret !== client.siret) {
        const existingClientWithSiret = await this.clientRepo.findOne({ 
          where: { siret: createDto.client.siret } 
        });
        if (existingClientWithSiret && existingClientWithSiret.id !== client.id) {
          // Le SIRET appartient à un autre client, ne pas mettre à jour
          console.log(`[FACTURE SERVICE] ⚠️ SIRET ${createDto.client.siret} appartient à un autre client, mise à jour ignorée`);
          shouldUpdateClient = false;
        }
      }
      
      if (shouldUpdateClient) {
        if (createDto.client.nom) client.nom = createDto.client.nom;
        if (createDto.client.siret) client.siret = createDto.client.siret;
        if (createDto.client.raison_sociale) client.raison_sociale = createDto.client.raison_sociale;
        if (createDto.client.adresse_ligne1) client.adresse_ligne1 = createDto.client.adresse_ligne1;
        if (createDto.client.adresse_ligne2 !== undefined) client.adresse_ligne2 = createDto.client.adresse_ligne2;
        if (createDto.client.code_postal) client.code_postal = createDto.client.code_postal;
        if (createDto.client.ville) client.ville = createDto.client.ville;
        if (createDto.client.pays) client.pays = createDto.client.pays;
        if (createDto.client.email) client.email = createDto.client.email;
        await this.clientRepo.save(client);
      }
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
      moyen_paiement: createDto.moyen_paiement || undefined,
    });

    // ✅ Gérer le compte (destinataire)
    let compte: Compte | null = null;
    if (createDto.compteId) {
      // Si compteId est fourni, charger le compte existant
      compte = await this.compteRepo.findOne({ where: { id: createDto.compteId } });
      if (!compte) {
        throw new BadRequestException(`Compte with ID ${createDto.compteId} not found`);
      }
      
      // Mettre à jour les informations compte si fournies
      if (createDto.compte) {
        if (createDto.compte.destinataire_facture) compte.destinataire_facture = createDto.compte.destinataire_facture;
        if (createDto.compte.siret) compte.siret = createDto.compte.siret;
        if (createDto.compte.raison_sociale) compte.raison_sociale = createDto.compte.raison_sociale;
        if (createDto.compte.adresse_ligne1) compte.adresse_ligne1 = createDto.compte.adresse_ligne1;
        if (createDto.compte.adresse_ligne2 !== undefined) compte.adresse_ligne2 = createDto.compte.adresse_ligne2;
        if (createDto.compte.code_postal) compte.code_postal = createDto.compte.code_postal;
        if (createDto.compte.ville) compte.ville = createDto.compte.ville;
        if (createDto.compte.pays) compte.pays = createDto.compte.pays;
        await this.compteRepo.save(compte);
      }
      
      facture.compte = compte;
    } else if (createDto.compte) {
      // Si pas de compteId mais des infos compte, créer un nouveau compte
      const compteData: Partial<Compte> = {
        client: client as any,
        destinataire_facture: createDto.compte.destinataire_facture || '',
        siret: createDto.compte.siret || '',
        raison_sociale: createDto.compte.raison_sociale || '',
        adresse_ligne1: createDto.compte.adresse_ligne1 || '',
        adresse_ligne2: createDto.compte.adresse_ligne2 || undefined,
        code_postal: createDto.compte.code_postal || '',
        ville: createDto.compte.ville || '',
        pays: createDto.compte.pays || 'France',
        actif: true,
      };
      const newCompte = this.compteRepo.create(compteData);
      const savedCompte = await this.compteRepo.save(newCompte);
      facture.compte = savedCompte;
    }

    const savedFacture = await this.factureRepo.save(facture);

    // ✅ Gérer les articles si fournis
    if (createDto.articles && Array.isArray(createDto.articles) && createDto.articles.length > 0) {
      for (const articleDto of createDto.articles) {
        const factureArticle = this.factureArticleRepo.create({
          facture: savedFacture,
          description: articleDto.description || '',
          quantite: articleDto.quantite || '1',
          prix_unitaire: articleDto.prix_unitaire || '0',
          tva: articleDto.tva || '20',
          total_ligne_ht: articleDto.total_ligne_ht || '0',
          total_ligne_tva: String((Number(articleDto.total_ligne_ht || 0) * Number(articleDto.tva || 20)) / 100),
          total_ligne_ttc: articleDto.total_ligne_ttc || '0',
        });
        await this.factureArticleRepo.save(factureArticle);
      }
    }

    // Retourner la facture avec toutes ses relations
    return this.factureRepo.findOne({
      where: { id: savedFacture.id },
      relations: ['client', 'compte', 'factureArticles'],
    });
  }

  findAll() {
    return this.factureRepo.find({
      relations: ['client', 'compte', 'factureArticles'],
    });
  }

  findByClientId(clientId: number) {
    return this.factureRepo.find({
      where: { client: { id: clientId } },
      relations: ['client', 'compte', 'factureArticles'],
    });
  }

  async findByClientIds(clientIds: number[]) {
    if (clientIds.length === 0) {
      return [];
    }
    // Utiliser une query builder pour filtrer par plusieurs clientIds
    return this.factureRepo
      .createQueryBuilder('facture')
      .leftJoinAndSelect('facture.client', 'client')
      .leftJoinAndSelect('facture.compte', 'compte')
      .leftJoinAndSelect('facture.factureArticles', 'factureArticles')
      .where('client.id IN (:...clientIds)', { clientIds })
      .getMany();
  }

  findOne(id: number) {
    return this.factureRepo.findOne({
      where: { id },
      relations: ['client', 'compte', 'factureArticles', 'factureArticles.article'],
    });
  }

  findByNumeroFacture(numeroFacture: string) {
    return this.factureRepo.findOne({
      where: { numero_facture: numeroFacture },
      relations: ['client', 'compte', 'factureArticles'],
    });
  }

  async update(id: number, updateDto: any) {
    // Charger la facture existante avec ses relations
    const facture = await this.factureRepo.findOne({
      where: { id },
      relations: ['client', 'compte', 'factureArticles'],
    });

    if (!facture) {
      throw new BadRequestException(`Facture with ID ${id} not found`);
    }

    // Mettre à jour les champs de base de la facture
    if (updateDto.total_ht !== undefined) {
      facture.total_ht = updateDto.total_ht.toString();
    }
    if (updateDto.total_tva !== undefined) {
      facture.total_tva = updateDto.total_tva.toString();
    }
    if (updateDto.total_ttc !== undefined) {
      facture.total_ttc = updateDto.total_ttc.toString();
    }
    if (updateDto.date_emission) {
      facture.date_emission = new Date(updateDto.date_emission);
    }
    if (updateDto.moyen_paiement !== undefined) {
      facture.moyen_paiement = updateDto.moyen_paiement;
    }

    // Mettre à jour les informations client si fournies
    if (updateDto.client && facture.client) {
      if (updateDto.client.nom) facture.client.nom = updateDto.client.nom;
      if (updateDto.client.siret) facture.client.siret = updateDto.client.siret;
      if (updateDto.client.raison_sociale) facture.client.raison_sociale = updateDto.client.raison_sociale;
      if (updateDto.client.adresse_ligne1) facture.client.adresse_ligne1 = updateDto.client.adresse_ligne1;
      if (updateDto.client.adresse_ligne2 !== undefined) facture.client.adresse_ligne2 = updateDto.client.adresse_ligne2;
      if (updateDto.client.code_postal) facture.client.code_postal = updateDto.client.code_postal;
      if (updateDto.client.ville) facture.client.ville = updateDto.client.ville;
      if (updateDto.client.pays) facture.client.pays = updateDto.client.pays;
      if (updateDto.client.email) facture.client.email = updateDto.client.email;
      await this.clientRepo.save(facture.client);
    }

    // Mettre à jour les informations compte si fournies
    if (updateDto.compte) {
      if (!facture.compte) {
        // Créer un nouveau compte si nécessaire
        const compte = this.compteRepo.create({
          destinataire_facture: updateDto.compte.destinataire_facture || '',
          siret: updateDto.compte.siret || '',
          raison_sociale: updateDto.compte.raison_sociale || '',
          adresse_ligne1: updateDto.compte.adresse_ligne1 || '',
          adresse_ligne2: updateDto.compte.adresse_ligne2 || '',
          code_postal: updateDto.compte.code_postal || '',
          ville: updateDto.compte.ville || '',
          pays: updateDto.compte.pays || 'France',
          client: facture.client,
          actif: true,
        });
        facture.compte = await this.compteRepo.save(compte);
      } else {
        // Mettre à jour le compte existant
        if (updateDto.compte.destinataire_facture) facture.compte.destinataire_facture = updateDto.compte.destinataire_facture;
        if (updateDto.compte.siret) facture.compte.siret = updateDto.compte.siret;
        if (updateDto.compte.raison_sociale) facture.compte.raison_sociale = updateDto.compte.raison_sociale;
        if (updateDto.compte.adresse_ligne1) facture.compte.adresse_ligne1 = updateDto.compte.adresse_ligne1;
        if (updateDto.compte.adresse_ligne2 !== undefined) facture.compte.adresse_ligne2 = updateDto.compte.adresse_ligne2;
        if (updateDto.compte.code_postal) facture.compte.code_postal = updateDto.compte.code_postal;
        if (updateDto.compte.ville) facture.compte.ville = updateDto.compte.ville;
        if (updateDto.compte.pays) facture.compte.pays = updateDto.compte.pays;
        await this.compteRepo.save(facture.compte);
      }
    }

    // Sauvegarder la facture mise à jour
    const updatedFacture = await this.factureRepo.save(facture);

    // Gérer les articles si fournis
    if (updateDto.articles && Array.isArray(updateDto.articles)) {
      // Récupérer les articles existants
      const existingArticles = await this.factureArticleRepo.find({
        where: { facture: { id: facture.id } },
      });

      // Créer un map des IDs existants pour mise à jour
      const existingIds = new Set(existingArticles.map(a => a.id));
      const incomingIds = new Set(
        updateDto.articles
          .filter((a: any) => a.factureArticleId)
          .map((a: any) => a.factureArticleId)
      );

      // Supprimer les articles qui ne sont plus dans la liste
      const toDelete = existingArticles.filter(a => !incomingIds.has(a.id));
      if (toDelete.length > 0) {
        await this.factureArticleRepo.remove(toDelete);
      }

      // Mettre à jour ou créer les articles
      for (const articleDto of updateDto.articles) {
        if (articleDto.factureArticleId && existingIds.has(articleDto.factureArticleId)) {
          // Mettre à jour un article existant
          const existingArticle = existingArticles.find(a => a.id === articleDto.factureArticleId);
          if (existingArticle) {
            const qty = Number(articleDto.quantite) || 1;
            const price = Number(articleDto.prix_unitaire) || 0;
            const tva = Number(articleDto.tva) || 20;
            const totalHt = qty * price;
            const totalTva = totalHt * (tva / 100);
            const totalTtc = totalHt + totalTva;
            
            existingArticle.description = articleDto.description || '';
            existingArticle.quantite = qty.toString();
            existingArticle.prix_unitaire = price.toString();
            existingArticle.tva = tva.toString();
            existingArticle.total_ligne_ht = totalHt.toString();
            existingArticle.total_ligne_tva = totalTva.toString();
            existingArticle.total_ligne_ttc = totalTtc.toString();
            await this.factureArticleRepo.save(existingArticle);
          }
        } else {
          // Créer un nouvel article
          const qty = Number(articleDto.quantite) || 1;
          const price = Number(articleDto.prix_unitaire) || 0;
          const tva = Number(articleDto.tva) || 20;
          const totalHt = qty * price;
          const totalTva = totalHt * (tva / 100);
          const totalTtc = totalHt + totalTva;
          
          const newArticle = this.factureArticleRepo.create({
            facture: facture,
            description: articleDto.description || '',
            quantite: qty.toString(),
            prix_unitaire: price.toString(),
            tva: tva.toString(),
            total_ligne_ht: totalHt.toString(),
            total_ligne_tva: totalTva.toString(),
            total_ligne_ttc: totalTtc.toString(),
          });
          await this.factureArticleRepo.save(newArticle);
        }
      }
    }

    return this.factureRepo.findOne({
      where: { id: updatedFacture.id },
      relations: ['client', 'compte', 'factureArticles'],
    });
  }

  /**
   * Finaliser une facture (passer de brouillon à finalisé)
   */
  async finalize(id: number) {
    const facture = await this.factureRepo.findOne({
      where: { id },
      relations: ['client', 'compte', 'factureArticles'],
    });

    if (!facture) {
      throw new BadRequestException(`Facture with ID ${id} not found`);
    }

    // Vérifier que la facture est en brouillon
    if (facture.etat !== 'brouillon') {
      throw new BadRequestException(`Facture cannot be finalized. Current state: ${facture.etat}`);
    }

    // Mettre à jour l'état
    facture.etat = 'finalise' as any;
    await this.factureRepo.save(facture);

    console.log(`[FACTURE SERVICE] ✅ Facture ${id} finalisée`);

    return this.factureRepo.findOne({
      where: { id },
      relations: ['client', 'compte', 'factureArticles'],
    });
  }

  /**
   * Publier une facture (passer de finalisé à publié)
   */
  async publish(id: number) {
    const facture = await this.factureRepo.findOne({
      where: { id },
      relations: ['client', 'compte', 'factureArticles'],
    });

    if (!facture) {
      throw new BadRequestException(`Facture with ID ${id} not found`);
    }

    // Vérifier que la facture est finalisée ou en brouillon (on peut publier directement)
    if (facture.etat !== 'finalise' && facture.etat !== 'brouillon') {
      throw new BadRequestException(`Facture cannot be published. Current state: ${facture.etat}`);
    }

    // Mettre à jour l'état
    facture.etat = 'publie' as any;
    await this.factureRepo.save(facture);

    console.log(`[FACTURE SERVICE] ✅ Facture ${id} publiée`);

    return this.factureRepo.findOne({
      where: { id },
      relations: ['client', 'compte', 'factureArticles'],
    });
  }

  /**
   * Annuler une facture
   */
  async cancel(id: number) {
    const facture = await this.factureRepo.findOne({
      where: { id },
      relations: ['client', 'compte', 'factureArticles'],
    });

    if (!facture) {
      throw new BadRequestException(`Facture with ID ${id} not found`);
    }

    // Mettre à jour l'état
    facture.etat = 'annule' as any;
    await this.factureRepo.save(facture);

    console.log(`[FACTURE SERVICE] ✅ Facture ${id} annulée`);

    return this.factureRepo.findOne({
      where: { id },
      relations: ['client', 'compte', 'factureArticles'],
    });
  }
}
