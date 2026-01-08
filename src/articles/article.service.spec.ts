import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ArticleService } from './article.service';
import { Article } from '../entities/Article';
import { Client } from '../entities/Client';
import { HistoriqueArticle } from '../entities/HistoriqueArticle';
import { User } from '../entities/User';
import { FactureArticle } from '../entities/FactureArticle';
import { Facture } from '../entities/Facture';
import { BadRequestException } from '@nestjs/common';

describe('ArticleService', () => {
  let service: ArticleService;
  let mockArticleRepository: any;
  let mockClientRepository: any;
  let mockHistoriqueRepository: any;
  let mockUserRepository: any;
  let mockFactureArticleRepository: any;
  let mockFactureRepository: any;

  beforeEach(async () => {
    mockArticleRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
    };

    mockClientRepository = {
      findOne: jest.fn(),
    };

    mockHistoriqueRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
    };

    mockUserRepository = {
      findOne: jest.fn(),
    };

    mockFactureArticleRepository = {
      find: jest.fn(),
      save: jest.fn(),
    };

    mockFactureRepository = {
      find: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ArticleService,
        {
          provide: getRepositoryToken(Article),
          useValue: mockArticleRepository,
        },
        {
          provide: getRepositoryToken(Client),
          useValue: mockClientRepository,
        },
        {
          provide: getRepositoryToken(HistoriqueArticle),
          useValue: mockHistoriqueRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(FactureArticle),
          useValue: mockFactureArticleRepository,
        },
        {
          provide: getRepositoryToken(Facture),
          useValue: mockFactureRepository,
        },
      ],
    }).compile();

    service = module.get<ArticleService>(ArticleService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create an article with valid client', async () => {
      const createDto = {
        nom: 'Product A',
        code: 'PROD-001',
        unite: 'unite',
        prix_unitaire: 100.5,
        tva: 20,
        actif: true,
        clientId: 1,
      };

      const mockClient = { id: 1, nom: 'Client Test' };
      const mockArticle = {
        id: 1,
        nom: 'Product A',
        code: 'PROD-001',
        client: mockClient,
      };

      mockClientRepository.findOne.mockResolvedValue(mockClient);
      mockArticleRepository.create.mockReturnValue(mockArticle);
      mockArticleRepository.save.mockResolvedValue(mockArticle);
      // Mock historique repository pour éviter les erreurs dans logHistorique
      mockHistoriqueRepository.create.mockReturnValue({ id: 1, article: mockArticle });
      mockHistoriqueRepository.save.mockResolvedValue({ id: 1, article: mockArticle });

      const result = await service.create(createDto as any);

      expect(mockClientRepository.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
      });
      expect(mockArticleRepository.create).toHaveBeenCalled();
      expect(mockArticleRepository.save).toHaveBeenCalled();
      expect(result).toEqual(mockArticle);
    });

    it('should create an article without clientId', async () => {
      const createDto = {
        nom: 'Product B',
        code: 'PROD-002',
        unite: 'heure',
        prix_unitaire: 50,
        tva: 5.5,
        actif: true,
      };

      const mockArticle = {
        id: 2,
        nom: 'Product B',
        code: 'PROD-002',
        client: null,
      };

      mockArticleRepository.create.mockReturnValue(mockArticle);
      mockArticleRepository.save.mockResolvedValue(mockArticle);
      // Mock historique repository pour éviter les erreurs dans logHistorique
      mockHistoriqueRepository.create.mockReturnValue({ id: 1, article: mockArticle });
      mockHistoriqueRepository.save.mockResolvedValue({ id: 1, article: mockArticle });

      const result = await service.create(createDto as any);

      expect(mockClientRepository.findOne).not.toHaveBeenCalled();
      expect(result).toEqual(mockArticle);
    });

    it('should throw BadRequestException if client not found', async () => {
      const createDto = {
        nom: 'Product C',
        code: 'PROD-003',
        unite: 'kg',
        prix_unitaire: 25.75,
        tva: 10,
        actif: true,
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

    it('should convert numeric prix_unitaire to string', async () => {
      const createDto = {
        nom: 'Product D',
        code: 'PROD-004',
        unite: 'lot',
        prix_unitaire: 99.99,
        tva: 20,
        actif: false,
        clientId: 1,
      };

      const mockClient = { id: 1, nom: 'Client Test' };
      mockClientRepository.findOne.mockResolvedValue(mockClient);

      let createdData: any;
      mockArticleRepository.create.mockImplementation((data) => {
        createdData = { ...data, id: 1, nom: data.nom || 'Test Article' };
        return createdData;
      });
      mockArticleRepository.save.mockResolvedValue(createdData);
      // Mock historique repository pour éviter les erreurs dans logHistorique
      mockHistoriqueRepository.create.mockReturnValue({ id: 1, article: createdData });
      mockHistoriqueRepository.save.mockResolvedValue({ id: 1, article: createdData });

      await service.create(createDto as any);

      expect(createdData.prix_unitaire).toBe('99.99');
      expect(typeof createdData.prix_unitaire).toBe('string');
    });
  });

  describe('findAll', () => {
    it('should return all articles with relations', async () => {
      const mockArticles = [
        { id: 1, nom: 'Product A', client: { id: 1 } },
        { id: 2, nom: 'Product B', client: { id: 2 } },
        { id: 3, nom: 'Product C', client: null },
      ];

      mockArticleRepository.find.mockResolvedValue(mockArticles);
      mockFactureRepository.find.mockResolvedValue([]);

      const result = await service.findAll();

      expect(mockArticleRepository.find).toHaveBeenCalledWith({
        relations: ['client'],
      });
      expect(result).toEqual(mockArticles);
      expect(result).toHaveLength(3);
    });

    it('should return empty array if no articles exist', async () => {
      mockArticleRepository.find.mockResolvedValue([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
    });
  });
});
