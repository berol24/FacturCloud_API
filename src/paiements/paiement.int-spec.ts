import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../app.module';
import { PaiementService } from './paiement.service';
import { FactureService } from '../factures/facture.service';
import { Repository } from 'typeorm';
import { Client } from '../entities/Client';
import { MoyenPaiement } from '../dto/create-paiement.dto';
import { getRepositoryToken } from '@nestjs/typeorm';

describe('Paiement Service - Integration Tests', () => {
  let paiementService: PaiementService;
  let factureService: FactureService;
  let clientRepo: Repository<Client>;
  let app: TestingModule;
  let testClient: Client;
  let factureId: number;

  beforeAll(async () => {
    app = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    paiementService = app.get<PaiementService>(PaiementService);
    factureService = app.get<FactureService>(FactureService);
    clientRepo = app.get<Repository<Client>>(getRepositoryToken(Client));
    await app.init();

    // Create a test client
    testClient = await clientRepo.save({
      nom: 'Test Client - Paiement',
      email: `test-paiement-${Date.now()}@client.com`,
      editeur_facture: true,
    });

    // Create a facture for testing with valid total_ttc
    const facture = await factureService.create({
      numero_facture: `FAC-PAY-TEST-${Date.now()}`,
      type: 'facture' as const,
      date_emission: new Date(),
      total_ht: '1000.00',
      total_tva: '200.00',
      total_ttc: '1200.00',
      devise: 'EUR',
      clientId: testClient.id,
      compteId: null,
    } as any);

    factureId = facture.id;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Create', () => {
    it('should create a payment with all fields', async () => {
      const createDto = {
        factureId,
        date: new Date().toISOString(),
        moyen: MoyenPaiement.CHEQUE,
        montant: 100.5,
        reference: 'CHQ-INT-001',
      };

      const paiement = await paiementService.create(createDto);

      expect(paiement.moyen).toEqual(MoyenPaiement.CHEQUE);
      expect(paiement.montant).toEqual('100.5');
      expect(paiement.reference).toEqual('CHQ-INT-001');
      expect(paiement.facture).not.toBeUndefined();
    });

    it('should create a payment with different payment methods', async () => {
      const methods = [MoyenPaiement.VIREMENT, MoyenPaiement.CARTE, MoyenPaiement.AUTRE];

      for (const method of methods) {
        const createDto = {
          factureId,
          date: new Date().toISOString(),
          moyen: method,
          montant: 50,
          reference: `${method.toUpperCase()}-INT-001`,
        };

        const paiement = await paiementService.create(createDto);

        expect(paiement.moyen).toEqual(method);
      }
    });

    it('should reject payment with non-existent facture', async () => {
      const createDto = {
        factureId: 99999,
        date: new Date().toISOString(),
        moyen: MoyenPaiement.CHEQUE,
        montant: 100,
        reference: 'CHQ-INVALID',
      };

      await expect(paiementService.create(createDto)).rejects.toThrow();
    });
  });

  describe('FindAll', () => {
    it('should retrieve all payments', async () => {
      const paiements = await paiementService.findAll();

      expect(Array.isArray(paiements)).toBe(true);
      expect(paiements.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe('FindOne', () => {
    it('should find a payment by id', async () => {
      const createDto = {
        factureId,
        date: new Date().toISOString(),
        moyen: MoyenPaiement.CARTE,
        montant: 200,
        reference: 'CRT-INT-FIND',
      };

      const created = await paiementService.create(createDto);
      const paiements = await paiementService.findAll();
      const found = paiements.find(p => p.id === created.id);

      expect(found).not.toBeNull();
      expect(found?.moyen).toEqual(MoyenPaiement.CARTE);
    });
  });

  describe('FindByFactureId', () => {
    it('should find all payments for a facture', async () => {
      const paiements = await paiementService.findByFactureId(factureId);

      expect(Array.isArray(paiements)).toBe(true);
    });
  });
});
