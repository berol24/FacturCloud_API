import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Article } from '../entities/Article';
import { Client } from '../entities/Client';
import { HistoriqueArticle } from '../entities/HistoriqueArticle';
import { User } from '../entities/User';
import { FactureArticle } from '../entities/FactureArticle';
import { Facture } from '../entities/Facture';
import { CreateArticleDto } from '../dto/create-article.dto';

@Injectable()
export class ArticleService {
  constructor(
    @InjectRepository(Article)
    private readonly articleRepo: Repository<Article>,
    @InjectRepository(Client)
    private readonly clientRepo: Repository<Client>,
    @InjectRepository(HistoriqueArticle)
    private readonly historiqueRepo: Repository<HistoriqueArticle>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(FactureArticle)
    private readonly factureArticleRepo: Repository<FactureArticle>,
    @InjectRepository(Facture)
    private readonly factureRepo: Repository<Facture>,
  ) {}

  async create(createDto: CreateArticleDto, userId?: number) {
    // ✅ Vérifier et charger le client si fourni
    let client: Client | null = null;
    if (createDto.clientId) {
      client = await this.clientRepo.findOne({ where: { id: createDto.clientId } });
      if (!client) {
        throw new BadRequestException(`Client with ID ${createDto.clientId} not found`);
      }
    }

    // ✅ Créer l'article avec les relations mappées
    const article = this.articleRepo.create({
      nom: createDto.nom,
      code: createDto.code,
      unite: createDto.unite,
      prix_unitaire: createDto.prix_unitaire.toString(),
      tva: createDto.tva.toString(),
      actif: createDto.actif,
      client: client, // ✅ Mapper clientId vers client
    } as Partial<Article>);

    const savedArticle: Article = await this.articleRepo.save(article);

    // 📝 Enregistrer dans l'historique (seulement si l'article a été sauvegardé avec succès)
    if (savedArticle && savedArticle.id) {
      await this.logHistorique(savedArticle, userId, `Article "${savedArticle.nom || 'Sans nom'}" créé`);
    }

    return savedArticle;
  }

  async findAll(user?: any) {
    // Si pas d'utilisateur, retourner tous les articles (mode test)
    if (!user) {
      console.log('⚠️ MODE TEST: Aucun utilisateur trouvé, retour de tous les articles');
      return this.articleRepo.find({
        relations: ['client'],
      });
    }

    console.log('🔍 [GET /articles] Utilisateur décodé du token:', JSON.stringify({
      sub: user.sub,
      email: user.email,
      isSaasAdmin: user.isSaasAdmin,
      clients: user.clients,
      type: user.type
    }, null, 2));

    // Si c'est un admin SaaS, retourner tous les articles
    if (user.isSaasAdmin) {
      console.log('✅ Admin SaaS: retour de tous les articles');
      return this.articleRepo.find({
        relations: ['client'],
      });
    }

    // Récupérer les clientIds de l'utilisateur
    let clientIds: number[] = [];
    
    // Si c'est un user (non-admin), récupérer les IDs de ses clients
    if (user.clients && Array.isArray(user.clients) && user.clients.length > 0) {
      clientIds = user.clients.map((c: any) => c.clientId || c.id).filter((id: any) => id !== undefined);
      console.log('✅ User avec clients - IDs extraits:', clientIds);
    }
    
    // Si c'est un client direct (clientId dans le token)
    if (!clientIds.length && (user.clientId || user.sub)) {
      const clientId = user.clientId || user.sub;
      if (clientId && typeof clientId === 'number') {
        clientIds = [clientId];
        console.log('✅ Client direct avec ID:', clientId);
      }
    }

    // Si pas de clients associés, retourner un tableau vide
    if (clientIds.length === 0) {
      console.log('⚠️ Utilisateur sans clients associés, retour tableau vide');
      return [];
    }

    // Récupérer les factures de ces clients
    const factures = await this.factureRepo.find({
      where: { client: { id: In(clientIds) } },
      relations: ['factureArticles', 'factureArticles.article'],
    });

    // Extraire les IDs des articles uniques liés à ces factures
    const articleIds = new Set<number>();
    factures.forEach(facture => {
      facture.factureArticles?.forEach(fa => {
        if (fa.article?.id) {
          articleIds.add(fa.article.id);
        }
      });
    });

    console.log(`✅ ${articleIds.size} article(s) trouvé(s) pour ${clientIds.length} client(s)`);

    // Si aucun article trouvé, retourner un tableau vide
    if (articleIds.size === 0) {
      return [];
    }

    // Récupérer les articles avec leurs relations
    return this.articleRepo.find({
      where: { id: In(Array.from(articleIds)) },
      relations: ['client'],
    });
  }

  async findOne(id: number) {
    const article = await this.articleRepo.findOne({
      where: { id },
      relations: ['client', 'historiques'],
    });
    if (!article) {
      throw new NotFoundException(`Article with ID ${id} not found`);
    }
    return article;
  }

  async update(id: number, updateDto: Partial<CreateArticleDto>, userId?: number) {
    const article = await this.findOne(id);
    
    // Sauvegarder les anciennes valeurs pour la comparaison
    const oldPrixUnitaire = article.prix_unitaire;
    const oldTva = article.tva;
    const oldNom = article.nom;
    
    // Construire la description des changements
    const changes: string[] = [];
    if (updateDto.nom && updateDto.nom !== article.nom) {
      changes.push(`Nom: "${article.nom}" → "${updateDto.nom}"`);
    }
    if (updateDto.prix_unitaire !== undefined && updateDto.prix_unitaire.toString() !== article.prix_unitaire) {
      changes.push(`Prix: ${article.prix_unitaire}€ → ${updateDto.prix_unitaire}€`);
    }
    if (updateDto.tva !== undefined && updateDto.tva.toString() !== article.tva) {
      changes.push(`TVA: ${article.tva}% → ${updateDto.tva}%`);
    }
    if (updateDto.unite && updateDto.unite !== article.unite) {
      changes.push(`Unité: "${article.unite}" → "${updateDto.unite}"`);
    }
    if (updateDto.actif !== undefined && updateDto.actif !== article.actif) {
      changes.push(`Actif: ${article.actif} → ${updateDto.actif}`);
    }

    // Mettre à jour l'article
    Object.assign(article, {
      nom: updateDto.nom ?? article.nom,
      code: updateDto.code ?? article.code,
      unite: updateDto.unite ?? article.unite,
      prix_unitaire: updateDto.prix_unitaire?.toString() ?? article.prix_unitaire,
      tva: updateDto.tva?.toString() ?? article.tva,
      actif: updateDto.actif ?? article.actif,
    });

    const savedArticle = await this.articleRepo.save(article);

    // ✅ Mettre à jour les FactureArticle liés dans les factures non publiées
    const prixChanged = updateDto.prix_unitaire !== undefined && updateDto.prix_unitaire.toString() !== oldPrixUnitaire;
    const tvaChanged = updateDto.tva !== undefined && updateDto.tva.toString() !== oldTva;
    
    if (prixChanged || tvaChanged) {
      // Trouver tous les FactureArticle liés à cet article dans des factures non publiées
      const factureArticles = await this.factureArticleRepo.find({
        where: { article: { id: article.id } },
        relations: ['facture', 'article'],
      });

      // Filtrer ceux qui sont dans des factures non publiées
      const factureArticlesNonPubliees = factureArticles.filter(
        fa => fa.facture && fa.facture.etat !== 'publie'
      );

      console.log(`[ARTICLE SERVICE] ✅ ${factureArticlesNonPubliees.length} FactureArticle(s) trouvé(s) dans des factures non publiées`);

      // Mettre à jour chaque FactureArticle
      for (const factureArticle of factureArticlesNonPubliees) {
        const oldPrixFacture = factureArticle.prix_unitaire;
        const oldTvaFacture = factureArticle.tva;
        
        // Mettre à jour le prix unitaire et la TVA
        if (prixChanged) {
          factureArticle.prix_unitaire = updateDto.prix_unitaire!.toString();
        }
        if (tvaChanged) {
          factureArticle.tva = updateDto.tva!.toString();
        }
        
        // Recalculer les totaux
        const qty = Number(factureArticle.quantite) || 1;
        const price = Number(factureArticle.prix_unitaire) || 0;
        const tva = Number(factureArticle.tva) || 20;
        const totalHt = qty * price;
        const totalTva = totalHt * (tva / 100);
        const totalTtc = totalHt + totalTva;
        
        factureArticle.total_ligne_ht = totalHt.toString();
        factureArticle.total_ligne_tva = totalTva.toString();
        factureArticle.total_ligne_ttc = totalTtc.toString();
        
        await this.factureArticleRepo.save(factureArticle);
        
        // 📝 Créer un HistoriqueArticle pour cette modification
        const historiqueDescription = `FactureArticle mis à jour (Facture #${factureArticle.facture.numero_facture}): ` +
          `Prix ${oldPrixFacture}€ → ${factureArticle.prix_unitaire}€, ` +
          `TVA ${oldTvaFacture}% → ${factureArticle.tva}%`;
        
        await this.logHistorique(savedArticle, userId, historiqueDescription);
        
        console.log(`[ARTICLE SERVICE] ✅ FactureArticle ID=${factureArticle.id} mis à jour pour la facture #${factureArticle.facture.numero_facture}`);
      }
    }

    // 📝 Enregistrer dans l'historique si des changements
    if (changes.length > 0) {
      await this.logHistorique(savedArticle, userId, `Modifications: ${changes.join(', ')}`);
    }

    return savedArticle;
  }

  async delete(id: number, userId?: number) {
    const article = await this.findOne(id);
    
    // 📝 Enregistrer dans l'historique avant suppression
    await this.logHistorique(article, userId, `Article "${article.nom}" supprimé`);
    
    await this.articleRepo.remove(article);
    return { message: `Article with ID ${id} has been deleted` };
  }

  async getHistorique(articleId: number) {
    return this.historiqueRepo.find({
      where: { article: { id: articleId } },
      relations: ['article', 'user'],
      order: { date: 'DESC' },
    });
  }

  async getAllHistorique(user?: any, limit: number = 50) {
    // Si pas d'utilisateur, retourner tout l'historique (mode test)
    if (!user) {
      console.log('⚠️ MODE TEST: Aucun utilisateur trouvé, retour de tout l\'historique');
      return this.historiqueRepo.find({
        relations: ['article', 'user'],
        order: { date: 'DESC' },
        take: limit,
      });
    }

    // Si c'est un admin SaaS, retourner tout l'historique
    if (user.isSaasAdmin) {
      console.log('✅ Admin SaaS: retour de tout l\'historique');
      return this.historiqueRepo.find({
        relations: ['article', 'user'],
        order: { date: 'DESC' },
        take: limit,
      });
    }

    // Récupérer les clientIds de l'utilisateur
    let clientIds: number[] = [];
    
    // Si c'est un user (non-admin), récupérer les IDs de ses clients
    if (user.clients && Array.isArray(user.clients) && user.clients.length > 0) {
      clientIds = user.clients.map((c: any) => c.clientId || c.id).filter((id: any) => id !== undefined);
    }
    
    // Si c'est un client direct (clientId dans le token)
    if (!clientIds.length && (user.clientId || user.sub)) {
      const clientId = user.clientId || user.sub;
      if (clientId && typeof clientId === 'number') {
        clientIds = [clientId];
      }
    }

    // Si pas de clients associés, retourner un tableau vide
    if (clientIds.length === 0) {
      console.log('⚠️ Utilisateur sans clients associés, retour tableau vide pour l\'historique');
      return [];
    }

    // Récupérer les factures de ces clients
    const factures = await this.factureRepo.find({
      where: { client: { id: In(clientIds) } },
      relations: ['factureArticles', 'factureArticles.article'],
    });

    // Extraire les IDs des articles uniques liés à ces factures
    const articleIds = new Set<number>();
    factures.forEach(facture => {
      facture.factureArticles?.forEach(fa => {
        if (fa.article?.id) {
          articleIds.add(fa.article.id);
        }
      });
    });

    // Si aucun article trouvé, retourner un tableau vide
    if (articleIds.size === 0) {
      return [];
    }

    // Récupérer l'historique pour ces articles
    return this.historiqueRepo.find({
      where: { article: { id: In(Array.from(articleIds)) } },
      relations: ['article', 'user'],
      order: { date: 'DESC' },
      take: limit,
    });
  }

  private async logHistorique(article: Article, userId: number | undefined, description: string) {
    try {
      // Vérifier que l'article existe et a un ID
      if (!article || !article.id) {
        console.warn(`[HISTORIQUE ARTICLE] ⚠️ Impossible d'enregistrer l'historique: article invalide`);
        return;
      }

      const historique = this.historiqueRepo.create({
        article: article,
        user: userId ? { id: userId } as User : undefined,
        description: description,
        date: new Date(),
      });

      const saved = await this.historiqueRepo.save(historique);
      if (saved && saved.id) {
        console.log(`[HISTORIQUE ARTICLE] ✅ ${description} - ID: ${saved.id}, UserId: ${userId || 'N/A'}`);
      }
    } catch (error) {
      console.error(`[HISTORIQUE ARTICLE] ❌ Erreur lors de l'enregistrement:`, error);
      // Ne pas bloquer l'opération principale si l'historique échoue
    }
  }
}
