import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ClientService } from './client.service';
import { Client } from '../entities/Client';
import { User } from '../entities/User';
import { ClientUser } from '../entities/ClientUser';
import { BadRequestException } from '@nestjs/common';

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
      const createDto = { nom: 'Client Test', email: 'test@client.com', editeur_facture: true };
      const mockClient = { id: 1, ...createDto };

      mockClientRepository.create.mockReturnValue(mockClient);
      mockClientRepository.save.mockResolvedValue(mockClient);

      const result = await service.create(createDto as any);

      expect(mockClientRepository.create).toHaveBeenCalledWith(createDto);
      expect(mockClientRepository.save).toHaveBeenCalledWith(mockClient);
      expect(result).toEqual(mockClient);
    });

    it('should throw BadRequestException if email already exists', async () => {
      const createDto = { nom: 'Client Test', email: 'test@client.com', editeur_facture: true };
      mockClientRepository.findOne.mockResolvedValue({ id: 1, ...createDto });

      await expect(service.create(createDto as any)).rejects.toThrow(BadRequestException);
      expect(mockClientRepository.findOne).toHaveBeenCalledWith({ where: { email: createDto.email } });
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
