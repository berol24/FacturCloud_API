import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../app.module';
import { ArticleService } from './article.service';
import { Repository } from 'typeorm';
import { Client } from '../entities/Client';
import { UniteType } from '../dto/create-article.dto';
import { getRepositoryToken } from '@nestjs/typeorm';

describe('Article Service - Integration Tests', () => {
  let articleService: ArticleService;
  let clientRepo: Repository<Client>;
  let app: TestingModule;
  let testClient: Client;

  beforeAll(async () => {
    app = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    articleService = app.get<ArticleService>(ArticleService);
    clientRepo = app.get<Repository<Client>>(getRepositoryToken(Client));
    await app.init();

    // Create a test client
    testClient = await clientRepo.save({
      nom: 'Test Client - Article',
      email: `test-article-${Date.now()}@client.com`,
      editeur_facture: true,
    });
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Create', () => {
    it('should create an article with all fields', async () => {
      const createDto = {
        nom: 'Article Intégration 1',
        code: 'ART-INT-001',
        unite: UniteType.UNITE,
        prix_unitaire: 100,
        tva: 20,
        actif: true,
        clientId: testClient.id,
      };

      const articles = await articleService.create(createDto);
      const article = Array.isArray(articles) ? articles[0] : articles;

      expect(article.nom).toEqual('Article Intégration 1');
      expect(article.code).toEqual('ART-INT-001');
      expect(article.prix_unitaire).toEqual('100');
      expect(article.tva).toEqual('20');
      expect(article.actif).toBe(true);
      expect(article.client).toBeDefined();
    });

    it('should create an article with decimal prix_unitaire', async () => {
      const createDto = {
        nom: 'Article Décimal',
        code: 'ART-INT-002',
        unite: UniteType.KG,
        prix_unitaire: 25.5,
        tva: 5.5,
        actif: true,
        clientId: testClient.id,
      };

      const articles = await articleService.create(createDto);
      const article = Array.isArray(articles) ? articles[0] : articles;

      expect(article.nom).toEqual('Article Décimal');
      expect(article.prix_unitaire).toEqual('25.5');
      expect(parseFloat(article.tva)).toBeCloseTo(5.5, 1);
    });

    it('should create an article without client', async () => {
      const createDto = {
        nom: 'Article No Client',
        code: 'ART-INT-NC',
        unite: UniteType.SERVICE,
        prix_unitaire: 50,
        tva: 10,
        actif: true,
        clientId: undefined,
      };

      const articles = await articleService.create(createDto);
      const article = Array.isArray(articles) ? articles[0] : articles;

      expect(article.nom).toEqual('Article No Client');
      expect(article.client).toBeNull();
    });
  });

  describe('FindAll', () => {
    it('should retrieve all articles', async () => {
      const articles = await articleService.findAll();

      expect(Array.isArray(articles)).toBe(true);
      expect(articles.length).toBeGreaterThanOrEqual(0);
    });

    it('should retrieve articles with client relations', async () => {
      const articles = await articleService.findAll();

      const articlesWithClient = articles.filter(a => a.client);
      if (articlesWithClient.length > 0) {
        expect(articlesWithClient[0].client).toBeDefined();
      }
    });
  });
});

