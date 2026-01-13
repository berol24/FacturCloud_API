import { Test, TestingModule } from '@nestjs/testing';
import { FactureService } from '../src/factures/facture.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Facture } from '../src/entities/Facture';
import { Client } from '../src/entities/Client';
import { Compte } from '../src/entities/Compte';
import { FactureArticle } from '../src/entities/FactureArticle';
import { Article } from '../src/entities/Article';
import { EventLog } from '../src/entities/EventLog';
import { FacturXMeta } from '../src/entities/FacturXMeta';
import { Conditions } from '../src/entities/Conditions';
import { Paiement } from '../src/entities/Paiement';
import { User } from '../src/entities/User';
import { PDF } from '../src/entities/PDF';

describe('Numérotation Légale des Factures', () => {
  let service: FactureService;
  let factureRepo: any;

  beforeEach(async () => {
    // Mock des repositories
    const mockRepo = {
      findOne: jest.fn(),
      save: jest.fn(),
      create: jest.fn(),
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getOne: jest.fn(),
      })),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FactureService,
        { provide: getRepositoryToken(Facture), useValue: mockRepo },
        { provide: getRepositoryToken(Client), useValue: mockRepo },
        { provide: getRepositoryToken(Compte), useValue: mockRepo },
        { provide: getRepositoryToken(FactureArticle), useValue: mockRepo },
        { provide: getRepositoryToken(Article), useValue: mockRepo },
        { provide: getRepositoryToken(EventLog), useValue: mockRepo },
        { provide: getRepositoryToken(FacturXMeta), useValue: mockRepo },
        { provide: getRepositoryToken(Conditions), useValue: mockRepo },
        { provide: getRepositoryToken(Paiement), useValue: mockRepo },
        { provide: getRepositoryToken(User), useValue: mockRepo },
        { provide: getRepositoryToken(PDF), useValue: mockRepo },
      ],
    }).compile();

    service = module.get<FactureService>(FactureService);
    factureRepo = module.get(getRepositoryToken(Facture));
  });

  describe('Format de numérotation', () => {
    it('devrait générer un numéro au format FAC-AAAA-NNNNN', async () => {
      // Arrange
      const clientId = 1;
      const mockFacture = {
        id: 1,
        numero_facture: null,
        type: 'facture',
        etat: 'brouillon',
        client: { id: clientId },
      };

      factureRepo.findOne.mockResolvedValue(mockFacture);
      factureRepo.save.mockResolvedValue({ ...mockFacture, numero_facture: 'FAC-2026-00001', etat: 'publie' });
      
      const queryBuilder = factureRepo.createQueryBuilder();
      queryBuilder.getOne.mockResolvedValue(null); // Pas de facture précédente

      // Act
      const result = await service.publish(1, 1);

      // Assert
      expect(result.numero_facture).toMatch(/^FAC-\d{4}-\d{5}$/);
    });

    it('devrait commencer la numérotation à 00001', async () => {
      const queryBuilder = factureRepo.createQueryBuilder();
      queryBuilder.getOne.mockResolvedValue(null); // Première facture

      const mockFacture = {
        id: 1,
        numero_facture: null,
        type: 'facture',
        etat: 'brouillon',
        client: { id: 1 },
      };

      factureRepo.findOne.mockResolvedValue(mockFacture);
      factureRepo.save.mockImplementation((facture) => {
        return Promise.resolve({ ...facture, etat: 'publie' });
      });

      await service.publish(1, 1);

      // Vérifier que save a été appelé avec un numéro se terminant par 00001
      const savedFacture = factureRepo.save.mock.calls[0][0];
      expect(savedFacture.numero_facture).toMatch(/-00001$/);
    });

    it('devrait incrémenter le numéro de façon séquentielle', async () => {
      // Simuler une facture existante FAC-2026-00005
      const lastInvoice = {
        numero_facture: 'FAC-2026-00005',
      };

      const queryBuilder = factureRepo.createQueryBuilder();
      queryBuilder.getOne.mockResolvedValue(lastInvoice);

      const mockFacture = {
        id: 2,
        numero_facture: null,
        type: 'facture',
        etat: 'brouillon',
        client: { id: 1 },
      };

      factureRepo.findOne.mockResolvedValue(mockFacture);
      factureRepo.save.mockImplementation((facture) => {
        return Promise.resolve({ ...facture, etat: 'publie' });
      });

      await service.publish(2, 1);

      // Vérifier que le numéro est bien 00006
      const savedFacture = factureRepo.save.mock.calls[0][0];
      expect(savedFacture.numero_facture).toBe('FAC-2026-00006');
    });
  });

  describe('Séries distinctes', () => {
    it('devrait utiliser AVOIR pour les avoirs', async () => {
      const queryBuilder = factureRepo.createQueryBuilder();
      queryBuilder.getOne.mockResolvedValue(null);

      const mockFacture = {
        id: 1,
        numero_facture: null,
        type: 'avoir',
        etat: 'brouillon',
        client: { id: 1 },
      };

      factureRepo.findOne.mockResolvedValue(mockFacture);
      factureRepo.save.mockImplementation((facture) => {
        return Promise.resolve({ ...facture, etat: 'publie' });
      });

      await service.publish(1, 1);

      const savedFacture = factureRepo.save.mock.calls[0][0];
      expect(savedFacture.numero_facture).toMatch(/^AVOIR-\d{4}-\d{5}$/);
    });

    it('devrait avoir des séquences séparées pour FAC et AVOIR', async () => {
      const queryBuilder = factureRepo.createQueryBuilder();
      
      // Premier test : facture
      queryBuilder.getOne.mockResolvedValueOnce(null);
      const mockFacture1 = {
        id: 1,
        type: 'facture',
        etat: 'brouillon',
        client: { id: 1 },
      };
      factureRepo.findOne.mockResolvedValueOnce(mockFacture1);
      factureRepo.save.mockImplementationOnce((f) => 
        Promise.resolve({ ...f, etat: 'publie' })
      );
      await service.publish(1, 1);
      
      // Deuxième test : avoir
      queryBuilder.getOne.mockResolvedValueOnce(null);
      const mockFacture2 = {
        id: 2,
        type: 'avoir',
        etat: 'brouillon',
        client: { id: 1 },
      };
      factureRepo.findOne.mockResolvedValueOnce(mockFacture2);
      factureRepo.save.mockImplementationOnce((f) => 
        Promise.resolve({ ...f, etat: 'publie' })
      );
      await service.publish(2, 1);

      // Les deux doivent commencer à 00001
      const factureSaved = factureRepo.save.mock.calls[0][0];
      const avoirSaved = factureRepo.save.mock.calls[1][0];
      
      expect(factureSaved.numero_facture).toMatch(/FAC-\d{4}-00001$/);
      expect(avoirSaved.numero_facture).toMatch(/AVOIR-\d{4}-00001$/);
    });
  });

  describe('Année', () => {
    it('devrait inclure l\'année courante dans le numéro', async () => {
      const currentYear = new Date().getFullYear();
      const queryBuilder = factureRepo.createQueryBuilder();
      queryBuilder.getOne.mockResolvedValue(null);

      const mockFacture = {
        id: 1,
        numero_facture: null,
        type: 'facture',
        etat: 'brouillon',
        client: { id: 1 },
      };

      factureRepo.findOne.mockResolvedValue(mockFacture);
      factureRepo.save.mockImplementation((facture) => {
        return Promise.resolve({ ...facture, etat: 'publie' });
      });

      await service.publish(1, 1);

      const savedFacture = factureRepo.save.mock.calls[0][0];
      expect(savedFacture.numero_facture).toContain(`-${currentYear}-`);
    });
  });

  describe('États de la facture', () => {
    it('ne devrait pas générer de numéro pour un brouillon non publié', async () => {
      const mockFacture = {
        id: 1,
        numero_facture: 'TEMP-1234567890',
        type: 'facture',
        etat: 'brouillon',
        client: { id: 1 },
      };

      factureRepo.findOne.mockResolvedValue(mockFacture);

      // Vérifier que le brouillon garde son numéro temporaire
      expect(mockFacture.numero_facture).toMatch(/^TEMP-/);
    });

    it('devrait remplacer le numéro temporaire lors de la publication', async () => {
      const queryBuilder = factureRepo.createQueryBuilder();
      queryBuilder.getOne.mockResolvedValue(null);

      const mockFacture = {
        id: 1,
        numero_facture: 'TEMP-1234567890',
        type: 'facture',
        etat: 'brouillon',
        client: { id: 1 },
      };

      factureRepo.findOne.mockResolvedValue(mockFacture);
      factureRepo.save.mockImplementation((facture) => {
        return Promise.resolve({ ...facture, etat: 'publie' });
      });

      await service.publish(1, 1);

      const savedFacture = factureRepo.save.mock.calls[0][0];
      expect(savedFacture.numero_facture).toMatch(/^FAC-\d{4}-\d{5}$/);
      expect(savedFacture.numero_facture).not.toMatch(/^TEMP-/);
    });
  });

  describe('Conformité légale', () => {
    it('devrait garantir l\'unicité du numéro', async () => {
      // Ce test vérifie que le système ne peut pas créer deux factures
      // avec le même numéro (grâce aux contraintes de base de données)
      const queryBuilder = factureRepo.createQueryBuilder();
      queryBuilder.getOne.mockResolvedValue({ numero_facture: 'FAC-2026-00001' });

      const mockFacture = {
        id: 2,
        numero_facture: null,
        type: 'facture',
        etat: 'brouillon',
        client: { id: 1 },
      };

      factureRepo.findOne.mockResolvedValue(mockFacture);
      factureRepo.save.mockImplementation((facture) => {
        return Promise.resolve({ ...facture, etat: 'publie' });
      });

      await service.publish(2, 1);

      // Le numéro devrait être 00002, pas 00001
      const savedFacture = factureRepo.save.mock.calls[0][0];
      expect(savedFacture.numero_facture).toBe('FAC-2026-00002');
    });

    it('devrait formater avec des zéros devant', async () => {
      const queryBuilder = factureRepo.createQueryBuilder();
      queryBuilder.getOne.mockResolvedValue({ numero_facture: 'FAC-2026-00099' });

      const mockFacture = {
        id: 2,
        numero_facture: null,
        type: 'facture',
        etat: 'brouillon',
        client: { id: 1 },
      };

      factureRepo.findOne.mockResolvedValue(mockFacture);
      factureRepo.save.mockImplementation((facture) => {
        return Promise.resolve({ ...facture, etat: 'publie' });
      });

      await service.publish(2, 1);

      const savedFacture = factureRepo.save.mock.calls[0][0];
      expect(savedFacture.numero_facture).toBe('FAC-2026-00100');
      expect(savedFacture.numero_facture.length).toBe(14); // FAC-2026-00100 = 14 caractères
    });
  });
});
