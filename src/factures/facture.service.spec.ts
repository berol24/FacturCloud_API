import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { FactureService } from './facture.service';
import { Facture } from '../entities/Facture';
import { Client } from '../entities/Client';
import { Compte } from '../entities/Compte';
import { FactureArticle } from '../entities/FactureArticle';
import { Article } from '../entities/Article';
import { EventLog } from '../entities/EventLog';
import { FacturXMeta } from '../entities/FacturXMeta';
import { Conditions } from '../entities/Conditions';
import { Paiement } from '../entities/Paiement';
import { User } from '../entities/User';
import { PDF } from '../entities/PDF';
import { BadRequestException } from '@nestjs/common';

describe('FactureService', () => {
  let service: FactureService;
  let mockFactureRepository: any;
  let mockClientRepository: any;
  let mockCompteRepository: any;
  let mockFactureArticleRepository: any;
  let mockArticleRepository: any;
  let mockEventLogRepository: any;
  let mockFacturXMetaRepository: any;
  let mockConditionsRepository: any;
  let mockPaiementRepository: any;
  let mockUserRepository: any;
  let mockPDFRepository: any;

  beforeEach(async () => {
    // Mock repositories
    mockFactureRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
    };

    mockClientRepository = {
      findOne: jest.fn(),
    };

    mockCompteRepository = {
      findOne: jest.fn(),
    };

    mockFactureArticleRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      remove: jest.fn(),
    };

    mockArticleRepository = {
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    };

    mockEventLogRepository = {
      create: jest.fn(),
      save: jest.fn(),
    };

    mockFacturXMetaRepository = {
      create: jest.fn(),
      save: jest.fn(),
    };

    mockConditionsRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      remove: jest.fn(),
    };

    mockPaiementRepository = {
      find: jest.fn(),
    };

    mockUserRepository = {
      findOne: jest.fn(),
    };

    mockPDFRepository = {
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
      find: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FactureService,
        {
          provide: getRepositoryToken(Facture),
          useValue: mockFactureRepository,
        },
        {
          provide: getRepositoryToken(Client),
          useValue: mockClientRepository,
        },
        {
          provide: getRepositoryToken(Compte),
          useValue: mockCompteRepository,
        },
        {
          provide: getRepositoryToken(FactureArticle),
          useValue: mockFactureArticleRepository,
        },
        {
          provide: getRepositoryToken(Article),
          useValue: mockArticleRepository,
        },
        {
          provide: getRepositoryToken(EventLog),
          useValue: mockEventLogRepository,
        },
        {
          provide: getRepositoryToken(FacturXMeta),
          useValue: mockFacturXMetaRepository,
        },
        {
          provide: getRepositoryToken(Conditions),
          useValue: mockConditionsRepository,
        },
        {
          provide: getRepositoryToken(Paiement),
          useValue: mockPaiementRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(PDF),
          useValue: mockPDFRepository,
        },
      ],
    }).compile();

    service = module.get<FactureService>(FactureService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a facture with a valid client', async () => {
      const createDto = {
        numero_facture: 'F-2025-001',
        type: 'facture',
        date_emission: '2025-12-10T00:00:00Z',
        total_ht: 1000,
        total_tva: 200,
        total_ttc: 1200,
        devise: 'EUR',
        clientId: 1,
      };

      const mockClient = { id: 1, nom: 'Client Test' };
      const mockFacture = {
        id: 1,
        numero_facture: 'F-2025-001',
        client: mockClient,
        etat: 'brouillon',
      };

      mockClientRepository.findOne.mockResolvedValue(mockClient);
      mockFactureRepository.create.mockReturnValue(mockFacture);
      mockFactureRepository.save.mockResolvedValue(mockFacture);
      mockFactureRepository.findOne.mockResolvedValue(mockFacture);

      const result = await service.create(createDto as any);

      expect(mockClientRepository.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
      });
      expect(mockFactureRepository.create).toHaveBeenCalled();
      expect(mockFactureRepository.save).toHaveBeenCalled();
      expect(result).toEqual(mockFacture);
    });

    it('should throw BadRequestException if client not found', async () => {
      const createDto = {
        numero_facture: 'F-2025-001',
        type: 'facture',
        date_emission: '2025-12-10T00:00:00Z',
        total_ht: 1000,
        total_tva: 200,
        total_ttc: 1200,
        devise: 'EUR',
        clientId: 999,
      };

      mockClientRepository.findOne.mockResolvedValue(null);

      await expect(service.create(createDto as any)).rejects.toThrow(
        BadRequestException,
      );
      expect(mockClientRepository.findOne).toHaveBeenCalledWith({
        where: { id: 999 },
      });
    });

    it('should create a facture with optional compteId', async () => {
      const createDto = {
        numero_facture: 'F-2025-002',
        type: 'facture',
        date_emission: '2025-12-10T00:00:00Z',
        total_ht: 500,
        total_tva: 100,
        total_ttc: 600,
        devise: 'EUR',
        clientId: 1,
        compteId: 2,
      };

      const mockClient = { id: 1, nom: 'Client Test' };
      const mockCompte = { id: 2, numero: 'ACC-001' };
      const mockFacture = {
        id: 2,
        numero_facture: 'F-2025-002',
        client: mockClient,
        compte: mockCompte,
        etat: 'brouillon',
      };

      mockClientRepository.findOne.mockResolvedValue(mockClient);
      mockCompteRepository.findOne.mockResolvedValue(mockCompte);
      mockFactureRepository.create.mockReturnValue(mockFacture);
      mockFactureRepository.save.mockResolvedValue(mockFacture);
      mockFactureRepository.findOne.mockResolvedValue(mockFacture);

      const result = await service.create(createDto as any);

      expect(mockCompteRepository.findOne).toHaveBeenCalledWith({
        where: { id: 2 },
      });
      expect(result).toEqual(mockFacture);
    });

    it('should throw BadRequestException if compte not found', async () => {
      const createDto = {
        numero_facture: 'F-2025-003',
        type: 'facture',
        date_emission: '2025-12-10T00:00:00Z',
        total_ht: 500,
        total_tva: 100,
        total_ttc: 600,
        devise: 'EUR',
        clientId: 1,
        compteId: 999,
      };

      const mockClient = { id: 1, nom: 'Client Test' };
      mockClientRepository.findOne.mockResolvedValue(mockClient);
      mockCompteRepository.findOne.mockResolvedValue(null);

      await expect(service.create(createDto as any)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should set default values for etat and paid_status', async () => {
      const createDto = {
        numero_facture: 'F-2025-004',
        type: 'facture',
        date_emission: '2025-12-10T00:00:00Z',
        total_ht: 1000,
        total_tva: 200,
        total_ttc: 1200,
        devise: 'EUR',
        clientId: 1,
      };

      const mockClient = { id: 1, nom: 'Client Test' };
      mockClientRepository.findOne.mockResolvedValue(mockClient);

      let createdData: any;
      
      // Créer un objet mock pour la facture sauvegardée
      const mockSavedFacture = {
        id: 1,
        numero_facture: 'F-2025-004',
        type: 'facture',
        date_emission: new Date('2025-12-10T00:00:00Z'),
        total_ht: '1000',
        total_tva: '200',
        total_ttc: '1200',
        devise: 'EUR',
        client: mockClient,
        etat: 'brouillon',
        paid_status: 'non_paye',
      };
      
      mockFactureRepository.create.mockImplementation((data) => {
        createdData = data;
        return data;
      });
      
      // Mock save pour retourner la facture avec un id
      mockFactureRepository.save.mockResolvedValue(mockSavedFacture);
      
      // Mock findOne pour retourner la facture sauvegardée
      mockFactureRepository.findOne.mockResolvedValue(mockSavedFacture);

      await service.create(createDto as any);

      expect(createdData.etat).toBe('brouillon');
      expect(createdData.paid_status).toBe('non_paye');
    });
  });

  describe('findAll', () => {
    it('should return all factures with relations loaded', async () => {
      const mockFactures = [
        { id: 1, numero_facture: 'F-2025-001', client: { id: 1 } },
        { id: 2, numero_facture: 'F-2025-002', client: { id: 2 } },
      ];

      mockFactureRepository.find.mockResolvedValue(mockFactures);

      const result = await service.findAll();

      expect(mockFactureRepository.find).toHaveBeenCalledWith({
        relations: ['client', 'compte', 'factureArticles', 'factureArticles.article'],
        order: {
          publish_date: 'DESC',
          date_emission: 'DESC',
          created_at: 'DESC',
          id: 'DESC',
        },
      });
      expect(result).toEqual(mockFactures);
      expect(result).toHaveLength(2);
    });

    it('should return empty array if no factures exist', async () => {
      mockFactureRepository.find.mockResolvedValue([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
      expect(result).toHaveLength(0);
    });
  });
});
