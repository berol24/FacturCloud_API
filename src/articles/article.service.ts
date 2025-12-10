import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Article } from '../entities/Article';
import { Client } from '../entities/Client';
import { CreateArticleDto } from '../dto/create-article.dto';

@Injectable()
export class ArticleService {
  constructor(
    @InjectRepository(Article)
    private readonly articleRepo: Repository<Article>,
    @InjectRepository(Client)
    private readonly clientRepo: Repository<Client>,
  ) {}

  async create(createDto: CreateArticleDto) {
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
    } as any);

    return this.articleRepo.save(article);
  }

  findAll() {
    return this.articleRepo.find({
      relations: ['client'],
    });
  }
}
