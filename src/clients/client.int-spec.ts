import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../app.module';
import { ClientService } from './client.service';
import { Repository } from 'typeorm';
import { Client } from '../entities/Client';
import { getRepositoryToken } from '@nestjs/typeorm';

describe('Client Service - Integration Tests', () => {
  let clientService: ClientService;
  let clientRepo: Repository<Client>;
  let app: TestingModule;

  beforeAll(async () => {
    app = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    clientService = app.get<ClientService>(ClientService);
    clientRepo = app.get<Repository<Client>>(getRepositoryToken(Client));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Create', () => {
    it('should create a client successfully', async () => {
      const createDto = {
        nom: 'Client Intégration',
        email: `test-int-${Date.now()}@client.com`,
        editeur_facture: true,
        userEmail: `user-int-${Date.now()}@test.com`,
        password: 'TestPassword123!',
        userNom: 'Test',
        userPrenom: 'User',
      };

      const client = await clientService.create(createDto);

      expect(client.nom).toEqual('Client Intégration');
      expect(client.email).toEqual(createDto.email);
      expect(client.editeur_facture).toBe(true);
    });

    it('should not allow duplicate emails', async () => {
      const timestamp = Date.now();
      const createDto = {
        nom: 'Client Dup',
        email: `duplicate-${timestamp}@client.com`,
        editeur_facture: true,
        userEmail: `user-dup-${timestamp}@test.com`,
        password: 'TestPassword123!',
        userNom: 'Duplicate',
        userPrenom: 'Test',
      };

      await clientService.create(createDto);

      await expect(clientService.create(createDto)).rejects.toThrow();
    });
  });

  describe('FindAll', () => {
    it('should retrieve all clients', async () => {
      const clients = await clientService.findAll();

      expect(Array.isArray(clients)).toBe(true);
      expect(clients.length).toBeGreaterThanOrEqual(0);
    });
  });
});
