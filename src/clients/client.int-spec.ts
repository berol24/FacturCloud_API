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
      const ts = Date.now();
      const createDto = {
        prenom: 'User',
        nom: 'Test',
        userEmail: `user-int-${ts}@test.com`,
        password: 'TestPassword123!',
        nomClient: 'Client Intégration',
        clientEmail: `test-int-${ts}@client.com`,
        editeur_facture: true,
      } as any;

      const result = await clientService.create(createDto);

      expect(result.client.nom).toEqual('Client Intégration');
      expect(result.client.email).toEqual(createDto.clientEmail);
      expect(result.client.editeur_facture).toBe(true);
    });

    it('should not allow duplicate emails', async () => {
      const timestamp = Date.now();
      const createDto = {
        prenom: 'Test',
        nom: 'Duplicate',
        userEmail: `user-dup-${timestamp}@test.com`,
        password: 'TestPassword123!',
        nomClient: 'Client Dup',
        clientEmail: `duplicate-${timestamp}@client.com`,
        editeur_facture: true,
      } as any;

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
