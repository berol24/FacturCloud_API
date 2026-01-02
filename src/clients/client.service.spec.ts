import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ClientService } from './client.service';
import { Client } from '../entities/Client';
import { User } from '../entities/User';
import { ClientUser } from '../entities/ClientUser';
import { ConflictException } from '@nestjs/common';

describe('ClientService', () => {
  let service: ClientService;
  let mockClientRepository: any;
  let mockUserRepository: any;
  let mockClientUserRepository: any;

  beforeEach(async () => {
    mockClientRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
    };

    mockUserRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
    };

    mockClientUserRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClientService,
        {
          provide: getRepositoryToken(Client),
          useValue: mockClientRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(ClientUser),
          useValue: mockClientUserRepository,
        },
      ],
    }).compile();

    service = module.get<ClientService>(ClientService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a client successfully', async () => {
      const createDto = {
        prenom: 'Jean',
        nom: 'Dupont',
        userEmail: 'jean.dupont@example.com',
        password: 'SecurePassword123!',
        nomClient: 'Entreprise Dupont SARL',
        clientEmail: 'contact@dupont.com',
        editeur_facture: true,
      };

      const mockUser = { id: 1, email: createDto.userEmail, prenom: createDto.prenom, nom: createDto.nom };
      const mockClient = { id: 1, nom: createDto.nomClient, email: createDto.clientEmail, editeur_facture: true };
      const mockClientUser = { id: 1, user: mockUser, client: mockClient };

      mockUserRepository.findOne.mockResolvedValue(null);
      mockUserRepository.create.mockReturnValue(mockUser);
      mockUserRepository.save.mockResolvedValue(mockUser);

      mockClientRepository.create.mockReturnValue(mockClient);
      mockClientRepository.save.mockResolvedValue(mockClient);

      mockClientUserRepository.create.mockReturnValue(mockClientUser);
      mockClientUserRepository.save.mockResolvedValue(mockClientUser);

      const result = await service.create(createDto as any);

      expect(mockUserRepository.findOne).toHaveBeenCalledWith({ where: { email: createDto.userEmail } });
      expect(mockUserRepository.create).toHaveBeenCalled();
      expect(mockUserRepository.save).toHaveBeenCalled();
      expect(mockClientRepository.create).toHaveBeenCalled();
      expect(mockClientRepository.save).toHaveBeenCalled();
      expect(result).toEqual({
        client: mockClient,
        user: {
          id: mockUser.id,
          prenom: createDto.prenom,
          nom: createDto.nom,
          email: createDto.userEmail,
        },
        message: 'Client et utilisateur créés avec succès',
      });
    });

    it('should throw ConflictException if email already exists', async () => {
      const createDto = {
        prenom: 'Jean',
        nom: 'Dupont',
        userEmail: 'jean.dupont@example.com',
        password: 'SecurePassword123!',
        nomClient: 'Entreprise Dupont SARL',
      };

      const existingUser = { id: 1, email: createDto.userEmail };
      mockUserRepository.findOne.mockResolvedValue(existingUser);

      await expect(service.create(createDto as any)).rejects.toThrow(ConflictException);
      expect(mockUserRepository.findOne).toHaveBeenCalledWith({ where: { email: createDto.userEmail } });
    });
  });

  describe('findAll', () => {
    it('should return all clients', async () => {
      const clients = [{ id: 1, nom: 'Client 1' }, { id: 2, nom: 'Client 2' }];
      mockClientRepository.find.mockResolvedValue(clients);

      const result = await service.findAll();

      expect(mockClientRepository.find).toHaveBeenCalled();
      expect(result).toEqual(clients);
    });

    it('should return empty array if no clients exist', async () => {
      mockClientRepository.find.mockResolvedValue([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
    });
  });
});
