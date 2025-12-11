import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from '../src/entities/User';
import { Client } from '../src/entities/Client';
import request from 'supertest';
import * as bcrypt from 'bcryptjs';

describe('Articles - E2E Tests', () => {
  let app: INestApplication;
  let userRepo: Repository<User>;
  let clientRepo: Repository<Client>;
  let testUser: User;
  let testClient: Client;
  let authToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    userRepo = moduleFixture.get<Repository<User>>(getRepositoryToken(User));
    clientRepo = moduleFixture.get<Repository<Client>>(getRepositoryToken(Client));

    // Create test client
    testClient = await clientRepo.save({
      nom: `E2E Articles Client - ${Date.now()}`,
      email: `e2e-articles-${Date.now()}@test.com`,
      editeur_facture: true,
    });

    // Create test user
    const hashedPassword = await bcrypt.hash('testpassword123', 10);
    testUser = await userRepo.save({
      prenom: 'Test',
      nom: 'Articles',
      email: `e2e-articles-user-${Date.now()}@test.com`,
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
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /articles', () => {
    it('should create a new article', async () => {
      const response = await request(app.getHttpServer())
        .post('/articles')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          nom: 'Product E2E Test',
          code: `PROD-E2E-${Date.now()}`,
          unite: 'unite',
          prix_unitaire: 99.99,
          tva: 20,
          actif: true,
          clientId: testClient.id,
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.nom).toBe('Product E2E Test');
      expect(response.body.prix_unitaire).toBe('99.99');
    });

    it('should create article with different unit types', async () => {
      const unites = ['unite', 'heure', 'kg', 'lot', 'service'];

      for (const unite of unites) {
        const response = await request(app.getHttpServer())
          .post('/articles')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            nom: `Article ${unite}`,
            code: `ART-${unite}-${Date.now()}`,
            unite,
            prix_unitaire: 50,
            tva: 20,
            actif: true,
            clientId: testClient.id,
          });

        expect(response.status).toBe(201);
        expect(response.body.unite).toBe(unite);
      }
    });

    it('should reject invalid unite type', async () => {
      const response = await request(app.getHttpServer())
        .post('/articles')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          nom: 'Bad Article',
          code: `BAD-${Date.now()}`,
          unite: 'invalid_type',
          prix_unitaire: 50,
          tva: 20,
          actif: true,
          clientId: testClient.id,
        });

      expect(response.status).toBe(400);
    });

    it('should reject without JWT token', async () => {
      const response = await request(app.getHttpServer())
        .post('/articles')
        .send({
          nom: 'Unauth Article',
          code: `UNAUTH-${Date.now()}`,
          unite: 'unite',
          prix_unitaire: 50,
          tva: 20,
          actif: true,
          clientId: testClient.id,
        });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /articles', () => {
    it('should retrieve all articles', async () => {
      const response = await request(app.getHttpServer())
        .get('/articles')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should reject GET without JWT token', async () => {
      const response = await request(app.getHttpServer())
        .get('/articles');

      expect(response.status).toBe(401);
    });
  });
});
