import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PaiementService } from './paiement.service';
import { Paiement } from '../entities/Paiement';
import { Facture } from '../entities/Facture';
import { BadRequestException } from '@nestjs/common';

describe('PaiementService', () => {
  let service: PaiementService;
  let mockPaiementRepository: any;
  let mockFactureRepository: any;

  beforeEach(async () => {
    mockPaiementRepository = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
    };

    mockFactureRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaiementService,
        {
          provide: getRepositoryToken(Paiement),
          useValue: mockPaiementRepository,
        },
        {
          provide: getRepositoryToken(Facture),
          useValue: mockFactureRepository,
        },
      ],
    }).compile();

    service = module.get<PaiementService>(PaiementService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a payment with valid facture', async () => {
      const createDto = {
        factureId: 1,
        date: '2025-12-10T10:00:00Z',
        moyen: 'virement',
        montant: 500,
        reference: 'VIR-2025-001',
      };

      const mockFacture = { 
        id: 1, 
        numero_facture: 'F-2025-001',
        total_ttc: '1000.00',
        paiements: []
      };
      const mockPaiement = {
        id: 1,
        facture: mockFacture,
        montant: '500.00',
        moyen: 'virement',
      };

      mockFactureRepository.findOne.mockResolvedValue(mockFacture);
      mockPaiementRepository.find.mockResolvedValue([]); // Pour calculateTotalPaid
      mockPaiementRepository.create.mockReturnValue(mockPaiement);
      mockPaiementRepository.save.mockResolvedValue(mockPaiement);

      const result = await service.create(createDto as any);

      expect(mockFactureRepository.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: ['paiements']
      });
      expect(mockPaiementRepository.create).toHaveBeenCalled();
      expect(mockPaiementRepository.save).toHaveBeenCalled();
      expect(result).toEqual(mockPaiement);
    });

    it('should throw BadRequestException if facture not found', async () => {
      const createDto = {
        factureId: 999,
        date: '2025-12-10T10:00:00Z',
        moyen: 'cheque',
        montant: 1000,
        reference: 'CHQ-2025-001',
      };

      mockFactureRepository.findOne.mockResolvedValue(null);

      await expect(service.create(createDto as any)).rejects.toThrow(
        BadRequestException,
      );
      expect(mockFactureRepository.findOne).toHaveBeenCalledWith({
        where: { id: 999 },
        relations: ['paiements']
      });
    });

    it('should convert montant to string', async () => {
      const createDto = {
        factureId: 1,
        date: '2025-12-10T10:00:00Z',
        moyen: 'carte',
        montant: 250.5,
        reference: 'CARD-2025-001',
      };

      const mockFacture = { 
        id: 1, 
        numero_facture: 'F-2025-001',
        total_ttc: '1000.00',
        paiements: []
      };
      mockFactureRepository.findOne.mockResolvedValue(mockFacture);
      mockPaiementRepository.find.mockResolvedValue([]); // Pour calculateTotalPaid
      mockFactureRepository.save.mockResolvedValue(mockFacture); // Pour updateFacturePaymentStatus

      let createdData: any;
      mockPaiementRepository.create.mockImplementation((data) => {
        createdData = data;
        return data;
      });
      mockPaiementRepository.save.mockResolvedValue(createdData);

      await service.create(createDto as any);

      expect(createdData.montant).toBe('250.5');
      expect(typeof createdData.montant).toBe('string');
    });

    it('should handle all payment methods', async () => {
      const methods = ['cheque', 'virement', 'carte', 'autre'];

      for (const method of methods) {
        const createDto = {
          factureId: 1,
          date: '2025-12-10T10:00:00Z',
          moyen: method,
          montant: 100,
          reference: `REF-${method}`,
        };

        const mockFacture = { 
          id: 1, 
          numero_facture: 'F-2025-001',
          total_ttc: '1000.00',
          paiements: []
        };
        const mockPaiement = {
          id: 1,
          facture: mockFacture,
          montant: '100.00',
          moyen: method,
        };

        mockFactureRepository.findOne.mockResolvedValue(mockFacture);
        mockPaiementRepository.find.mockResolvedValue([]); // Pour calculateTotalPaid
        mockPaiementRepository.create.mockReturnValue(mockPaiement);
        mockPaiementRepository.save.mockResolvedValue(mockPaiement);
        mockFactureRepository.save.mockResolvedValue(mockFacture); // Pour updateFacturePaymentStatus

        const result = await service.create(createDto as any);
        expect(result.moyen).toBe(method);
      }
    });
  });

  describe('findAll', () => {
    it('should return all payments with relations', async () => {
      const mockPaiements = [
        {
          id: 1,
          facture: { id: 1, numero_facture: 'F-2025-001' },
          montant: '500.00',
        },
        {
          id: 2,
          facture: { id: 2, numero_facture: 'F-2025-002' },
          montant: '1000.00',
        },
      ];

      mockPaiementRepository.find.mockResolvedValue(mockPaiements);

      const result = await service.findAll();

      expect(mockPaiementRepository.find).toHaveBeenCalledWith({
        relations: ['facture'],
        order: { date: 'DESC' }
      });
      expect(result).toEqual(mockPaiements);
      expect(result).toHaveLength(2);
    });

    it('should return empty array if no payments exist', async () => {
      mockPaiementRepository.find.mockResolvedValue([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
    });
  });

  describe('findByFactureId', () => {
    it('should return payments for a specific facture', async () => {
      const mockPaiements = [
        {
          id: 1,
          facture: { id: 1, numero_facture: 'F-2025-001' },
          montant: '300.00',
        },
        {
          id: 2,
          facture: { id: 1, numero_facture: 'F-2025-001' },
          montant: '200.00',
        },
      ];

      mockPaiementRepository.find.mockResolvedValue(mockPaiements);

      const result = await service.findByFactureId(1);

      expect(mockPaiementRepository.find).toHaveBeenCalledWith({
        where: { facture: { id: 1 } },
        relations: ['facture'],
        order: { date: 'DESC' }
      });
      expect(result).toHaveLength(2);
      expect(result.every((p) => p.facture.id === 1)).toBe(true);
    });

    it('should return empty array if facture has no payments', async () => {
      mockPaiementRepository.find.mockResolvedValue([]);

      const result = await service.findByFactureId(999);

      expect(result).toEqual([]);
    });
  });
});
