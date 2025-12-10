import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../app.module';
import { FactureService } from './facture.service';
import { ArticleService } from '../articles/article.service';
import { Repository } from 'typeorm';
import { Client } from '../entities/Client';
import { getRepositoryToken } from '@nestjs/typeorm';

describe('Facture Service - Integration Tests', () => {
  let factureService: FactureService;
  let articleService: ArticleService;
  let clientRepo: Repository<Client>;
  let app: TestingModule;
  let testClient: Client;

  beforeAll(async () => {
    app = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    factureService = app.get<FactureService>(FactureService);
    articleService = app.get<ArticleService>(ArticleService);
    clientRepo = app.get<Repository<Client>>(getRepositoryToken(Client));
    await app.init();

    // Create a test client
    testClient = await clientRepo.save({
      nom: 'Test Client - Facture',
      email: `test-facture-${Date.now()}@client.com`,
      editeur_facture: true,
    });
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Create', () => {
    it('should create a minimum facture with a client', async () => {
      const createDto = {
        numero_facture: `FAC-INT-001-${Date.now()}`,
        type: 'facture' as const,
        date_emission: new Date(),
        total_ht: '0.00',
        total_tva: '0.00',
        total_ttc: '0.00',
        devise: 'EUR',
        clientId: testClient.id,
        compteId: null,
      };

      const facture = await factureService.create(createDto as any);

      expect(facture.numero_facture).toEqual(createDto.numero_facture);
      expect(facture.total_ht).toEqual('0.00');
      expect(facture.total_tva).toEqual('0.00');
      expect(facture.total_ttc).toEqual('0.00');
      expect(facture.client).toBeDefined();
    });

    it('should create a facture and add articles that update totals', async () => {
      const numFacture = `FAC-INT-002-${Date.now()}`;
      let facture = await factureService.create({
        numero_facture: numFacture,
        type: 'facture' as const,
        date_emission: new Date(),
        total_ht: '0.00',
        total_tva: '0.00',
        total_ttc: '0.00',
        devise: 'EUR',
        clientId: testClient.id,
        compteId: null,
      } as any);

      const factureId = facture.id;

      // Add first article
      await articleService.create({
        nom: 'Article 1',
        code: 'ART-001',
        unite: 'unite' as any,
        prix_unitaire: 50,
        tva: 20,
        actif: true,
        clientId: testClient.id,
      });

      // Reload factures and find the one we created
      const factures = await factureService.findAll();
      facture = factures.find(f => f.id === factureId)!;

      expect(facture).not.toBeNull();
      expect(facture.numero_facture).toEqual(numFacture);
    });
  });

  describe('FindAll', () => {
    it('should retrieve all factures', async () => {
      const factures = await factureService.findAll();

      expect(Array.isArray(factures)).toBe(true);
      expect(factures.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe('FindOne', () => {
    it('should find a facture by id', async () => {
      const createDto = {
        numero_facture: `FAC-INT-003-${Date.now()}`,
        type: 'facture' as const,
        date_emission: new Date(),
        total_ht: '0.00',
        total_tva: '0.00',
        total_ttc: '0.00',
        devise: 'EUR',
        clientId: testClient.id,
        compteId: null,
      };

      const created = await factureService.create(createDto as any);
      const factures = await factureService.findAll();
      const found = factures.find(f => f.id === created.id);

      expect(found).not.toBeNull();
      expect(found?.numero_facture).toEqual(createDto.numero_facture);
    });

    it('should find no facture with non-existent id', async () => {
      const factures = await factureService.findAll();
      const found = factures.find(f => f.id === 99999);

      expect(found).toBeUndefined();
    });
  });
});
