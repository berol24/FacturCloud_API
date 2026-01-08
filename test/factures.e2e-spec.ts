import { INestApplication, ValidationPipe, BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from '../src/entities/User';
import { Client } from '../src/entities/Client';
import request from 'supertest';
import * as bcrypt from 'bcryptjs';

describe('Factures - E2E Tests', () => {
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
    
    // Appliquer les pipes de validation comme dans main.ts
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
        stopAtFirstError: false,
        exceptionFactory: (errors) => {
          const messages = errors.map(error => {
            const constraints = error.constraints || {};
            return Object.values(constraints).join(', ');
          });
          return new BadRequestException({
            statusCode: 400,
            message: 'Validation failed',
            errors: messages,
          });
        },
      }),
    );
    
    await app.init();

    userRepo = moduleFixture.get<Repository<User>>(getRepositoryToken(User));
    clientRepo = moduleFixture.get<Repository<Client>>(getRepositoryToken(Client));

    // Create test client
    testClient = await clientRepo.save({
      nom: `E2E Test Client - ${Date.now()}`,
      email: `e2e-client-${Date.now()}@test.com`,
      editeur_facture: true,
    });

    // Create test user with bcrypt password
    const hashedPassword = await bcrypt.hash('testpassword123', 10);
    testUser = await userRepo.save({
      prenom: 'Test',
      nom: 'User',
      email: `e2e-user-${Date.now()}@test.com`,
      passwordHash: hashedPassword,
      actif: true,
    });

    // Link user to client using raw query
    await userRepo.manager.query(
      'INSERT INTO ClientUser (clientId, userId, role) VALUES (?, ?, ?)',
      [testClient.id, testUser.id, 'Admin']
    );

    // Login and get JWT token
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

  describe('POST /invoices', () => {
    it('should create a new facture', async () => {
      const response = await request(app.getHttpServer())
        .post('/invoices')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          numero_facture: `FAC-E2E-${Date.now()}`,
          type: 'facture',
          etat: 'brouillon',
          moyen_paiement: 'virement',
          date_emission: new Date(),
          total_ht: '1000.00',
          total_tva: '200.00',
          total_ttc: '1200.00',
          devise: 'EUR',
          clientId: testClient.id,
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.numero_facture).toContain('FAC-E2E-');
      expect(response.body.total_ht).toEqual('1000.00');
    });

    it('should reject missing required fields', async () => {
      const response = await request(app.getHttpServer())
        .post('/invoices')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          numero_facture: `FAC-E2E-${Date.now()}`,
          // Missing type, date_emission, etc.
        });

      expect(response.status).toBe(400);
    });

    it('should reject request without JWT token', async () => {
      const response = await request(app.getHttpServer())
        .post('/invoices')
        .send({
          numero_facture: `FAC-E2E-${Date.now()}`,
          type: 'facture',
          date_emission: new Date(),
          total_ht: '1000.00',
          total_tva: '200.00',
          total_ttc: '1200.00',
          devise: 'EUR',
          clientId: testClient.id,
        });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /invoices', () => {
    it('should retrieve all factures', async () => {
      const response = await request(app.getHttpServer())
        .get('/invoices')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should reject GET without JWT token', async () => {
      const response = await request(app.getHttpServer())
        .get('/invoices');

      expect(response.status).toBe(401);
    });
  });

  describe('Authentication', () => {
    it('should login and return access_token', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: testUser.email,
          password: 'testpassword123',
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('access_token');
      expect(typeof response.body.access_token).toBe('string');
    });

    it('should reject invalid credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: testUser.email,
          password: 'wrongpassword',
        });

      expect(response.status).toBe(401);
    });

    it('should reject non-existent user', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'nonexistent@test.com',
          password: 'anypassword',
        });

      expect(response.status).toBe(401);
    });
  });
});
