import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Facture } from '../entities/Facture';
import { Client } from '../entities/Client';
import { Compte } from '../entities/Compte';
import { FactureArticle } from '../entities/FactureArticle';
import { Article } from '../entities/Article';
import { EventLog } from '../entities/EventLog';
import { FacturXMeta } from '../entities/FacturXMeta';
import { Conditions } from '../entities/Conditions';
import { Paiement } from '../entities/Paiement';
import { User } from '../entities/User';
import { PDF } from '../entities/PDF';
import { CreateFactureDto } from '../dto/create-facture.dto';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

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
    @InjectRepository(Article)
    private readonly articleRepo: Repository<Article>,
    @InjectRepository(EventLog)
    private readonly eventLogRepo: Repository<EventLog>,
    @InjectRepository(FacturXMeta)
    private readonly facturXMetaRepo: Repository<FacturXMeta>,
    @InjectRepository(Conditions)
    private readonly conditionsRepo: Repository<Conditions>,
    @InjectRepository(Paiement)
    private readonly paiementRepo: Repository<Paiement>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(PDF)
    private readonly pdfRepo: Repository<PDF>,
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
        if (createDto.client.iban !== undefined) client.iban = createDto.client.iban;
        if (createDto.client.bic !== undefined) client.bic = createDto.client.bic;
        await this.clientRepo.save(client);
      }
    }

    // ✅ Créer la facture avec les relations mappées
    // Les validations sont déjà faites par le ValidationPipe et le DTO
    const facture = this.factureRepo.create({
      numero_facture: createDto.numero_facture || `TEMP-${Date.now()}`, // Numéro temporaire, sera remplacé à la publication
      type: createDto.type,
      date_emission: new Date(createDto.date_emission),
      total_ht: String(createDto.total_ht ?? 0),
      total_tva: String(createDto.total_tva ?? 0),
      total_ttc: String(createDto.total_ttc ?? 0),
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
        // Récupérer l'article si articleId est fourni, sinon créer un nouvel article
        let article: Article | null = null;
        
        if (articleDto.articleId) {
          // Si articleId est fourni, récupérer l'article existant
          article = await this.articleRepo.findOne({ where: { id: articleDto.articleId } });
          if (article) {
            // ✅ Mettre à jour l'article existant avec le nouveau prix et TVA
            article.prix_unitaire = articleDto.prix_unitaire || article.prix_unitaire;
            article.tva = articleDto.tva || article.tva;
            // Optionnel : mettre à jour le nom si la description change
            if (articleDto.description && articleDto.description !== article.nom) {
              article.nom = articleDto.description;
            }
            article = await this.articleRepo.save(article);
            console.log(`[FACTURE SERVICE] ✅ Article existant mis à jour lors de la création: ID=${article.id}, prix_unitaire=${article.prix_unitaire}, tva=${article.tva}`);
          } else {
            console.warn(`Article with ID ${articleDto.articleId} not found, will create a new article`);
          }
        }
        
        // Si l'article n'existe pas, créer un nouvel article dans la table Article
        if (!article && articleDto.description) {
          // Générer un code unique pour le nouvel article
          const code = `AUTO-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          
          // Créer le nouvel article
          article = this.articleRepo.create({
            client: client, // Lier au client de la facture
            nom: articleDto.description,
            code: code,
            unite: 'unite', // Valeur par défaut, peut être ajustée
            prix_unitaire: articleDto.prix_unitaire || '0',
            tva: articleDto.tva || '20',
            actif: true
          });
          
          article = await this.articleRepo.save(article);
          console.log(`[FACTURE SERVICE] ✅ Nouvel article créé dans la table Article: ID=${article.id}, nom="${article.nom}"`);
        }
        
        // Créer le FactureArticle et le lier à l'article (s'il existe)
        const factureArticle = this.factureArticleRepo.create({
          facture: savedFacture,
          article: article || undefined, // Lier l'article si créé ou trouvé
          description: articleDto.description || '',
          quantite: articleDto.quantite || '1',
          prix_unitaire: articleDto.prix_unitaire || '0',
          tva: articleDto.tva || '20',
          total_ligne_ht: articleDto.total_ligne_ht || '0',
          total_ligne_tva: String((Number(articleDto.total_ligne_ht || 0) * Number(articleDto.tva || 20)) / 100),
          total_ligne_ttc: articleDto.total_ligne_ttc || '0',
        });
        await this.factureArticleRepo.save(factureArticle);
        console.log(`[FACTURE SERVICE] ✅ FactureArticle créé avec articleId=${article?.id || 'NULL'}`);
      }
    }

    // Retourner la facture avec toutes ses relations
    return this.factureRepo.findOne({
      where: { id: savedFacture.id },
      relations: ['client', 'compte', 'factureArticles', 'factureArticles.article'],
    });
  }

  findAll() {
    return this.factureRepo.find({
      relations: ['client', 'compte', 'factureArticles', 'factureArticles.article'],
      order: {
        publish_date: 'DESC',
        date_emission: 'DESC',
        created_at: 'DESC',
        id: 'DESC',
      },
    });
  }

  findByClientId(clientId: number) {
    return this.factureRepo.find({
      where: { client: { id: clientId } },
      relations: ['client', 'compte', 'factureArticles', 'factureArticles.article'],
      order: {
        publish_date: 'DESC',
        date_emission: 'DESC',
        created_at: 'DESC',
        id: 'DESC',
      },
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
      .leftJoinAndSelect('factureArticles.article', 'article')
      .where('client.id IN (:...clientIds)', { clientIds })
      .orderBy('facture.publish_date', 'DESC')
      .addOrderBy('facture.date_emission', 'DESC')
      .addOrderBy('facture.created_at', 'DESC')
      .addOrderBy('facture.id', 'DESC')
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
      relations: ['client', 'compte', 'factureArticles', 'factureArticles.article'],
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
      if (updateDto.client.iban !== undefined) facture.client.iban = updateDto.client.iban;
      if (updateDto.client.bic !== undefined) facture.client.bic = updateDto.client.bic;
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
      // Récupérer les articles existants avec la relation article
      const existingArticles = await this.factureArticleRepo.find({
        where: { facture: { id: facture.id } },
        relations: ['article'],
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
            
            // Mettre à jour l'article lié si articleId est fourni
            let linkedArticle: Article | null = null;
            if (articleDto.articleId) {
              linkedArticle = await this.articleRepo.findOne({ where: { id: articleDto.articleId } });
              if (linkedArticle) {
                existingArticle.article = linkedArticle;
              } else {
                console.warn(`Article with ID ${articleDto.articleId} not found, keeping existing article link`);
              }
            } else if (existingArticle.article) {
              // Si pas d'articleId dans le DTO mais qu'un article est déjà lié, utiliser celui-ci
              linkedArticle = existingArticle.article;
            }
            
            // ✅ Mettre à jour l'Article lié si présent (prix unitaire et TVA)
            if (linkedArticle) {
              linkedArticle.prix_unitaire = price.toString();
              linkedArticle.tva = tva.toString();
              // Optionnel : mettre à jour le nom si la description change
              if (articleDto.description && articleDto.description !== linkedArticle.nom) {
                linkedArticle.nom = articleDto.description;
              }
              await this.articleRepo.save(linkedArticle);
              console.log(`[FACTURE SERVICE] ✅ Article mis à jour: ID=${linkedArticle.id}, prix_unitaire=${price}, tva=${tva}`);
            }
            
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
          
          // Récupérer l'article si articleId est fourni, sinon créer un nouvel article
          let article: Article | null = null;
          
          if (articleDto.articleId) {
            // Si articleId est fourni, récupérer l'article existant
            article = await this.articleRepo.findOne({ where: { id: articleDto.articleId } });
            if (article) {
              // ✅ Mettre à jour l'article existant avec le nouveau prix et TVA
              article.prix_unitaire = price.toString();
              article.tva = tva.toString();
              // Optionnel : mettre à jour le nom si la description change
              if (articleDto.description && articleDto.description !== article.nom) {
                article.nom = articleDto.description;
              }
              article = await this.articleRepo.save(article);
              console.log(`[FACTURE SERVICE] ✅ Article existant mis à jour: ID=${article.id}, prix_unitaire=${price}, tva=${tva}`);
            } else {
              console.warn(`Article with ID ${articleDto.articleId} not found, will create a new article`);
            }
          }
          
          // Si l'article n'existe pas, créer un nouvel article dans la table Article
          if (!article && articleDto.description) {
            // Générer un code unique pour le nouvel article
            const code = `AUTO-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
            
            // Créer le nouvel article
            article = this.articleRepo.create({
              client: facture.client, // Lier au client de la facture
              nom: articleDto.description,
              code: code,
              unite: 'unite', // Valeur par défaut, peut être ajustée
              prix_unitaire: price.toString(),
              tva: tva.toString(),
              actif: true
            });
            
            article = await this.articleRepo.save(article);
            console.log(`[FACTURE SERVICE] ✅ Nouvel article créé dans la table Article: ID=${article.id}, nom="${article.nom}"`);
          }
          
          const newArticle = this.factureArticleRepo.create({
            facture: facture,
            article: article || undefined, // Lier l'article si créé ou trouvé
            description: articleDto.description || '',
            quantite: qty.toString(),
            prix_unitaire: price.toString(),
            tva: tva.toString(),
            total_ligne_ht: totalHt.toString(),
            total_ligne_tva: totalTva.toString(),
            total_ligne_ttc: totalTtc.toString(),
          });
          await this.factureArticleRepo.save(newArticle);
          console.log(`[FACTURE SERVICE] ✅ FactureArticle créé avec articleId=${article?.id || 'NULL'}`);
        }
      }
    }

    return this.factureRepo.findOne({
      where: { id: updatedFacture.id },
      relations: ['client', 'compte', 'factureArticles', 'factureArticles.article'],
    });
  }

  /**
   * Finaliser une facture (passer de brouillon à finalisé)
   */
  async finalize(id: number, userId?: number) {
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

    // 📝 Enregistrer l'événement dans EventLog
    await this.logEvent(facture.client, userId, 'Facture', facture.id, 'finalize', `Facture ${facture.numero_facture} finalisée`);

    console.log(`[FACTURE SERVICE] ✅ Facture ${id} finalisée`);

    return this.factureRepo.findOne({
      where: { id },
      relations: ['client', 'compte', 'factureArticles', 'factureArticles.article'],
    });
  }

  /**
   * Générer un numéro de facture conforme aux exigences légales françaises
   * Format: FAC-AAAA-NNNNN (ex: FAC-2026-00001)
   */
  private async generateInvoiceNumber(clientId: number, type: 'facture' | 'avoir', excludeFactureId?: number): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = type === 'avoir' ? 'AVOIR' : 'FAC';
    
    // Récupérer le dernier numéro de facture pour ce client et cette année (tous états confondus)
    const queryBuilder = this.factureRepo
      .createQueryBuilder('facture')
      .where('facture.clientId = :clientId', { clientId })
      .andWhere('facture.numero_facture LIKE :pattern', { pattern: `${prefix}-${year}-%` })
      .andWhere('facture.numero_facture NOT LIKE :tempPattern', { tempPattern: 'TEMP-%' });
    
    // Exclure la facture actuelle si elle existe déjà
    if (excludeFactureId) {
      queryBuilder.andWhere('facture.id != :excludeId', { excludeId: excludeFactureId });
    }
    
    const lastInvoice = await queryBuilder
      .orderBy('facture.numero_facture', 'DESC')
      .getOne();

    let nextNumber = 1;
    if (lastInvoice && lastInvoice.numero_facture) {
      // Extraire le numéro de la dernière facture
      const match = lastInvoice.numero_facture.match(/-([0-9]+)$/);
      if (match) {
        nextNumber = parseInt(match[1], 10) + 1;
      }
    }

    // Générer le numéro et vérifier l'unicité
    let attempts = 0;
    const maxAttempts = 100; // Limite de sécurité
    
    while (attempts < maxAttempts) {
      // Formater avec des zéros devant (5 chiffres)
      const formattedNumber = String(nextNumber).padStart(5, '0');
      const invoiceNumber = `${prefix}-${year}-${formattedNumber}`;
      
      // Vérifier si ce numéro existe déjà
      const existing = await this.factureRepo.findOne({
        where: { client: { id: clientId }, numero_facture: invoiceNumber },
      });
      
      if (!existing) {
        console.log(`[FACTURE SERVICE] 📋 Numéro de facture généré: ${invoiceNumber}`);
        return invoiceNumber;
      }
      
      // Le numéro existe, essayer le suivant
      console.log(`[FACTURE SERVICE] ⚠️ Numéro ${invoiceNumber} existe déjà, essai suivant...`);
      nextNumber++;
      attempts++;
    }
    
    // Si on arrive ici, on a épuisé toutes les tentatives
    throw new Error(`Impossible de générer un numéro de facture unique après ${maxAttempts} tentatives`);
  }

  /**
   * Publier une facture (passer de finalisé à publié)
   */
  async publish(id: number, userId?: number) {
    try {
      const facture = await this.factureRepo.findOne({
        where: { id },
        relations: ['client', 'compte', 'factureArticles', 'factureArticles.article'],
      });

      if (!facture) {
        throw new BadRequestException(`Facture with ID ${id} not found`);
      }

      // Vérifier que la facture a un client (requis pour la publication)
      if (!facture.client) {
        throw new BadRequestException(`Facture cannot be published: client is missing`);
      }

      // Vérifier que la facture est finalisée ou en brouillon (on peut publier directement)
      if (facture.etat !== 'finalise' && facture.etat !== 'brouillon') {
        throw new BadRequestException(`Facture cannot be published. Current state: ${facture.etat}`);
      }

      // ✅ Générer le numéro de facture légal si c'est un numéro temporaire ou absent
      if (!facture.numero_facture || facture.numero_facture.startsWith('TEMP-')) {
        facture.numero_facture = await this.generateInvoiceNumber(
          facture.client.id,
          facture.type as 'facture' | 'avoir',
          facture.id // Exclure la facture actuelle de la recherche
        );
        console.log(`[FACTURE SERVICE] 📋 Numéro de facture attribué: ${facture.numero_facture}`);
      }

      // Mettre à jour l'état et la date de publication
      facture.etat = 'publie' as any;
      facture.publish_date = new Date();
      
      // Essayer de sauvegarder avec gestion des doublons
      let saved = false;
      let retryCount = 0;
      const maxRetries = 3;
      
      while (!saved && retryCount < maxRetries) {
        try {
          await this.factureRepo.save(facture);
          saved = true;
        } catch (error: any) {
          // Si c'est une erreur de doublon, régénérer le numéro
          if (error.code === 'ER_DUP_ENTRY' && error.errno === 1062 && retryCount < maxRetries - 1) {
            console.log(`[FACTURE SERVICE] ⚠️ Numéro ${facture.numero_facture} en doublon, régénération...`);
            facture.numero_facture = await this.generateInvoiceNumber(
              facture.client.id,
              facture.type as 'facture' | 'avoir',
              facture.id
            );
            retryCount++;
          } else {
            // Autre erreur ou trop de tentatives
            throw error;
          }
        }
      }

      // 📝 Enregistrer l'événement dans EventLog
      try {
        await this.logEvent(facture.client, userId, 'Facture', facture.id, 'publish', `Facture ${facture.numero_facture} publiée`);
      } catch (logError) {
        console.error(`[FACTURE SERVICE] ⚠️ Erreur lors de l'enregistrement de l'événement:`, logError);
        // Ne pas bloquer la publication si l'événement ne peut pas être enregistré
      }

      // 📋 Créer les métadonnées Factur-X
      try {
        await this.createFacturXMeta(facture);
      } catch (metaError) {
        console.error(`[FACTURE SERVICE] ⚠️ Erreur lors de la création des métadonnées Factur-X:`, metaError);
        // Ne pas bloquer la publication si les métadonnées ne peuvent pas être créées
      }

      console.log(`[FACTURE SERVICE] ✅ Facture ${id} publiée avec numéro ${facture.numero_facture}`);

      return this.factureRepo.findOne({
        where: { id },
        relations: ['client', 'compte', 'factureArticles'],
      });
    } catch (error) {
      console.error(`[FACTURE SERVICE] ❌ Erreur lors de la publication de la facture ${id}:`, error);
      throw error;
    }
  }

  /**
   * Annuler une facture
   */
  async cancel(id: number, userId?: number) {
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

    // 📝 Enregistrer l'événement dans EventLog
    await this.logEvent(facture.client, userId, 'Facture', facture.id, 'cancel', `Facture ${facture.numero_facture} annulée`);

    console.log(`[FACTURE SERVICE] ✅ Facture ${id} annulée`);

    return this.factureRepo.findOne({
      where: { id },
      relations: ['client', 'compte', 'factureArticles'],
    });
  }

  // ═══════════════════════════════════════════════════════════════
  /**
   * Enregistrer un PDF dans la table PDF
   */
  async savePDF(factureId: number, pdfBuffer: Buffer, version: number = 1): Promise<PDF> {
    // Créer le répertoire de stockage s'il n'existe pas
    const storageDir = process.env.PDF_STORAGE_DIR || '/home/dev/storage/pdfs';
    if (!fs.existsSync(storageDir)) {
      fs.mkdirSync(storageDir, { recursive: true });
    }

    // Générer le nom de fichier
    const facture = await this.factureRepo.findOne({ where: { id: factureId } });
    const filename = `facture-${facture?.numero_facture || factureId}-facturx.pdf`;
    const filePath = path.join(storageDir, filename);

    // Sauvegarder le fichier sur le disque
    fs.writeFileSync(filePath, pdfBuffer);

    // Calculer le hash SHA256
    const hash = crypto.createHash('sha256').update(pdfBuffer).digest('hex');

    // Créer l'entrée dans la table PDF
    const pdf = this.pdfRepo.create({
      facture: { id: factureId } as Facture,
      chemin_fichier: filePath,
      hash_sha256: hash,
      version: version,
    });

    const savedPdf = await this.pdfRepo.save(pdf);
    console.log(`[FACTURE SERVICE] ✅ PDF enregistré: ID=${savedPdf.id}, chemin=${filePath}, hash=${hash.substring(0, 16)}...`);
    
    return savedPdf;
  }

  // MÉTHODES POUR LES TABLES AUXILIAIRES
  // ═══════════════════════════════════════════════════════════════

  /**
   * Enregistrer un événement dans le journal (EventLog)
   */
  async logEvent(
    client: Client | null | undefined,
    userId: number | undefined,
    entityType: 'Facture' | 'Article' | 'Compte' | 'PDF' | 'Paiement',
    entityId: number,
    action: 'create' | 'update' | 'finalize' | 'publish' | 'cancel' | 'download' | 'pay',
    details?: string
  ): Promise<EventLog> {
    const eventLog = this.eventLogRepo.create({
      client: client || undefined,
      user: userId ? { id: userId } as User : undefined,
      entity_type: entityType,
      entity_id: entityId,
      action: action,
      details: details,
      timestamp: new Date(),
    });
    
    const saved = await this.eventLogRepo.save(eventLog);
    console.log(`[EVENT LOG] 📝 ${action} sur ${entityType} #${entityId}`);
    return saved;
  }

  /**
   * Créer les métadonnées Factur-X lors de la publication
   */
  async createFacturXMeta(facture: Facture): Promise<FacturXMeta> {
    // Vérifier que la facture a un client (requis)
    if (!facture.client) {
      throw new BadRequestException(`Cannot create Factur-X metadata: facture client is missing`);
    }

    const meta = this.facturXMetaRepo.create({
      facture: facture,
      profil: 'BASIC' as any,
      json: JSON.stringify({
        invoiceNumber: facture.numero_facture || `F-${facture.id}`,
        issueDate: facture.date_emission,
        totalHT: facture.total_ht || 0,
        totalTVA: facture.total_tva || 0,
        totalTTC: facture.total_ttc || 0,
        seller: {
          name: facture.client.raison_sociale || facture.client.nom || 'Non spécifié',
          siret: facture.client.siret || null,
        },
        buyer: facture.compte ? {
          name: facture.compte.destinataire_facture || facture.compte.raison_sociale || 'Non spécifié',
          siret: facture.compte.siret || null,
        } : null,
        generatedAt: new Date().toISOString(),
      }),
    });
    
    const saved = await this.facturXMetaRepo.save(meta);
    console.log(`[FACTUR-X META] 📋 Métadonnées créées pour facture #${facture.id}`);
    return saved;
  }

  /**
   * Ajouter des conditions de paiement à une facture
   */
  async addConditions(factureId: number, description: string): Promise<Conditions> {
    const facture = await this.factureRepo.findOne({ where: { id: factureId } });
    if (!facture) {
      throw new BadRequestException(`Facture with ID ${factureId} not found`);
    }

    const conditions = this.conditionsRepo.create({
      facture: facture,
      description: description,
    });
    
    const saved = await this.conditionsRepo.save(conditions);
    console.log(`[CONDITIONS] 📄 Conditions ajoutées à la facture #${factureId}`);
    return saved;
  }

  /**
   * Obtenir les conditions d'une facture
   */
  async getConditions(factureId: number): Promise<Conditions[]> {
    return this.conditionsRepo.find({
      where: { facture: { id: factureId } },
    });
  }

  /**
   * Supprimer une condition
   */
  async deleteCondition(conditionId: number): Promise<void> {
    const condition = await this.conditionsRepo.findOne({
      where: { id: conditionId },
    });
    if (!condition) {
      throw new BadRequestException(`Condition with ID ${conditionId} not found`);
    }
    await this.conditionsRepo.remove(condition);
    console.log(`[CONDITIONS] 🗑️ Condition #${conditionId} supprimée`);
  }

  /**
   * Enregistrer un paiement pour une facture
   */
  async addPaiement(
    factureId: number,
    moyen: 'cheque' | 'virement' | 'carte' | 'autre',
    montant: number,
    reference: string,
    userId?: number
  ): Promise<Paiement> {
    const facture = await this.factureRepo.findOne({ 
      where: { id: factureId },
      relations: ['client']
    });
    if (!facture) {
      throw new BadRequestException(`Facture with ID ${factureId} not found`);
    }

    const paiement = this.paiementRepo.create({
      facture: facture,
      date: new Date(),
      moyen: moyen as any,
      montant: montant.toFixed(2),
      reference: reference,
    });
    
    const saved = await this.paiementRepo.save(paiement);
    
    // 📝 Enregistrer l'événement
    await this.logEvent(facture.client, userId, 'Paiement', saved.id, 'pay', 
      `Paiement de ${montant}€ par ${moyen} - Réf: ${reference}`);
    
    console.log(`[PAIEMENT] 💳 Paiement de ${montant}€ enregistré pour facture #${factureId}`);
    return saved;
  }

  /**
   * Obtenir les paiements d'une facture
   */
  async getPaiements(factureId: number): Promise<Paiement[]> {
    return this.paiementRepo.find({
      where: { facture: { id: factureId } },
      order: { date: 'DESC' },
    });
  }

  /**
   * Obtenir le journal des événements pour un client
   */
  async getEventLogs(clientId?: number, limit: number = 50): Promise<EventLog[]> {
    const where = clientId ? { client: { id: clientId } } : {};
    return this.eventLogRepo.find({
      where,
      relations: ['client', 'user'],
      order: { timestamp: 'DESC' },
      take: limit,
    });
  }
}
