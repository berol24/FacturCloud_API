import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from '../src/entities/User';
import { Client } from '../src/entities/Client';
import { Facture } from '../src/entities/Facture';
import { FactureService } from '../src/factures/facture.service';
import request from 'supertest';
import * as bcrypt from 'bcryptjs';

describe('Paiements - E2E Tests', () => {
  let app: INestApplication;
  let userRepo: Repository<User>;
  let clientRepo: Repository<Client>;
  let factureService: FactureService;
  let testUser: User;
  let testClient: Client;
  let testFacture: Facture;
  let authToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    userRepo = moduleFixture.get<Repository<User>>(getRepositoryToken(User));
    clientRepo = moduleFixture.get<Repository<Client>>(getRepositoryToken(Client));
    factureService = moduleFixture.get<FactureService>(FactureService);

    // Create test client
    testClient = await clientRepo.save({
      nom: `E2E Paiements Client - ${Date.now()}`,
      email: `e2e-paiements-${Date.now()}@test.com`,
      editeur_facture: true,
    });

    // Create test user
    const hashedPassword = await bcrypt.hash('testpassword123', 10);
    testUser = await userRepo.save({
      prenom: 'Test',
      nom: 'Paiements',
      email: `e2e-paiements-user-${Date.now()}@test.com`,
      passwordHash: hashedPassword,
      actif: true,
    });

    // Login
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: testUser.email,
        password: 'testpassword123',
      });

    authToken = loginResponse.body.access_token;

    // Create test facture
    testFacture = await factureService.create({
      numero_facture: `FAC-PAY-E2E-${Date.now()}`,
      type: 'facture' as any,
      etat: 'finalise' as any,
      moyen_paiement: 'virement' as any,
      date_emission: new Date(),
      total_ht: '1000.00',
      total_tva: '200.00',
      total_ttc: '1200.00',
      paid_status: 'non_paye' as any,
      devise: 'EUR',
      clientId: testClient.id,
    } as any);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /paiements', () => {
    it('should create a new payment', async () => {
      const response = await request(app.getHttpServer())
        .post('/paiements')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          date: new Date(),
          moyen: 'virement',
          montant: 500.00,
          reference: `PAY-${Date.now()}`,
          factureId: testFacture.id,
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.moyen).toBe('virement');
      expect(parseFloat(response.body.montant)).toBe(500.00);
    });

    it('should create payments with different payment methods', async () => {
      const moyens = ['cheque', 'virement', 'carte', 'autre'];

      for (const moyen of moyens) {
        const response = await request(app.getHttpServer())
          .post('/paiements')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            date: new Date(),
            moyen,
            montant: 100.00,
            reference: `PAY-${moyen}-${Date.now()}`,
            factureId: testFacture.id,
          });

        expect(response.status).toBe(201);
        expect(response.body.moyen).toBe(moyen);
      }
    });

    it('should reject invalid payment method', async () => {
      const response = await request(app.getHttpServer())
        .post('/paiements')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          date: new Date(),
          moyen: 'crypto_currency', // Invalid
          montant: 100.00,
          reference: `PAY-BAD-${Date.now()}`,
          factureId: testFacture.id,
        });

      expect(response.status).toBe(400);
    });

    it('should reject payment with non-existent facture', async () => {
      const response = await request(app.getHttpServer())
        .post('/paiements')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          date: new Date(),
          moyen: 'virement',
          montant: 100.00,
          reference: `PAY-NOFAC-${Date.now()}`,
          factureId: 99999,
        });

      expect(response.status).toBe(400);
    });

    it('should reject without JWT token', async () => {
      const response = await request(app.getHttpServer())
        .post('/paiements')
        .send({
          date: new Date(),
          moyen: 'virement',
          montant: 100.00,
          reference: `PAY-UNAUTH-${Date.now()}`,
          factureId: testFacture.id,
        });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /paiements', () => {
    it('should retrieve all payments', async () => {
      const response = await request(app.getHttpServer())
        .get('/paiements')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should reject GET without JWT token', async () => {
      const response = await request(app.getHttpServer())
        .get('/paiements');

      expect(response.status).toBe(401);
    });
  });
});
