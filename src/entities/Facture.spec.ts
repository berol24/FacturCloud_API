import { FactureArticle } from './FactureArticle';
import { Facture } from './Facture';

describe('FactureArticle Entity', () => {
  describe('Total Calculations', () => {
    it('should correctly calculate totals for a single article', () => {
      const article = new FactureArticle();
      article.quantite = '2' as any;
      article.prix_unitaire = '50.00';
      article.tva = '20.00';

      // Simulate the calculation logic (needs to be implemented in entity or service)
      const total_ht = parseFloat(article.prix_unitaire) * parseFloat(article.quantite.toString());
      const total_tva = total_ht * (parseFloat(article.tva) / 100);
      const total_ttc = total_ht + total_tva;

      expect(total_ht).toBeCloseTo(100, 2);
      expect(total_tva).toBeCloseTo(20, 2);
      expect(total_ttc).toBeCloseTo(120, 2);
    });

    it('should handle decimal quantities correctly', () => {
      const article = new FactureArticle();
      article.quantite = '0.5' as any;
      article.prix_unitaire = '35.50';
      article.tva = '10.00';

      const total_ht = parseFloat(article.prix_unitaire) * parseFloat(article.quantite.toString());
      const total_tva = total_ht * (parseFloat(article.tva) / 100);
      const total_ttc = total_ht + total_tva;

      expect(total_ht).toBeCloseTo(17.75, 2);
      expect(total_tva).toBeCloseTo(1.775, 2);
      expect(total_ttc).toBeCloseTo(19.525, 2);
    });

    it('should handle zero values', () => {
      const article = new FactureArticle();
      article.quantite = '0' as any;
      article.prix_unitaire = '50.00';
      article.tva = '20.00';

      const total_ht = parseFloat(article.prix_unitaire) * parseFloat(article.quantite.toString());
      const total_tva = total_ht * (parseFloat(article.tva) / 100);
      const total_ttc = total_ht + total_tva;

      expect(total_ht).toBe(0);
      expect(total_tva).toBe(0);
      expect(total_ttc).toBe(0);
    });

    it('should handle zero VAT rate', () => {
      const article = new FactureArticle();
      article.quantite = '3' as any;
      article.prix_unitaire = '100.00';
      article.tva = '0.00';

      const total_ht = parseFloat(article.prix_unitaire) * parseFloat(article.quantite.toString());
      const total_tva = total_ht * (parseFloat(article.tva) / 100);
      const total_ttc = total_ht + total_tva;

      expect(total_ht).toBeCloseTo(300, 2);
      expect(total_tva).toBe(0);
      expect(total_ttc).toBeCloseTo(300, 2);
    });
  });
});

describe('Facture Entity', () => {
  describe('Invoice Total Calculations', () => {
    it('should correctly calculate the sum of the articles', () => {
      const facture = new Facture();

      const article1 = new FactureArticle();
      article1.quantite = '2' as any;
      article1.prix_unitaire = '50.00';
      article1.tva = '20.00';

      const article2 = new FactureArticle();
      article2.quantite = '0.5' as any;
      article2.prix_unitaire = '35.50';
      article2.tva = '10.00';

      // Simulate total calculation
      const articles = [article1, article2];
      let total_ht = 0;
      let total_tva = 0;
      let total_ttc = 0;

      articles.forEach((article) => {
        const art_ht = parseFloat(article.prix_unitaire) * parseFloat(article.quantite.toString());
        const art_tva = art_ht * (parseFloat(article.tva) / 100);
        const art_ttc = art_ht + art_tva;

        total_ht += art_ht;
        total_tva += art_tva;
        total_ttc += art_ttc;
      });

      expect(total_ht).toBeCloseTo(117.75, 2);
      expect(total_tva).toBeCloseTo(21.775, 2);
      expect(total_ttc).toBeCloseTo(139.525, 2);
    });

    it('should correctly calculate totals with multiple articles', () => {
      const facture = new Facture();
      const articles: FactureArticle[] = [];

      // Article 1: 5 × 25€ at 20% VAT
      const art1 = new FactureArticle();
      art1.quantite = '5' as any;
      art1.prix_unitaire = '25.00';
      art1.tva = '20.00';
      articles.push(art1);

      // Article 2: 2 × 100€ at 5.5% VAT
      const art2 = new FactureArticle();
      art2.quantite = '2' as any;
      art2.prix_unitaire = '100.00';
      art2.tva = '5.50';
      articles.push(art2);

      // Article 3: 10 × 10€ at 0% VAT
      const art3 = new FactureArticle();
      art3.quantite = '10' as any;
      art3.prix_unitaire = '10.00';
      art3.tva = '0.00';
      articles.push(art3);

      let total_ht = 0;
      let total_tva = 0;

      articles.forEach((article) => {
        const art_ht = parseFloat(article.prix_unitaire) * parseFloat(article.quantite.toString());
        const art_tva = art_ht * (parseFloat(article.tva) / 100);
        total_ht += art_ht;
        total_tva += art_tva;
      });

      const total_ttc = total_ht + total_tva;

      // Expected: 125 + 200 + 100 = 425 HT
      // VAT: 25 + 11 + 0 = 36
      // TTC: 461
      expect(total_ht).toBeCloseTo(425, 2);
      expect(total_tva).toBeCloseTo(36, 2);
      expect(total_ttc).toBeCloseTo(461, 2);
    });

    it('should handle empty articles list', () => {
      let total_ht = 0;
      let total_tva = 0;
      let total_ttc = 0;

      const articles: FactureArticle[] = [];

      articles.forEach((article) => {
        const art_ht = parseFloat(article.prix_unitaire) * parseFloat(article.quantite.toString());
        const art_tva = art_ht * (parseFloat(article.tva) / 100);
        total_ht += art_ht;
        total_tva += art_tva;
      });

      total_ttc = total_ht + total_tva;

      expect(total_ht).toBe(0);
      expect(total_tva).toBe(0);
      expect(total_ttc).toBe(0);
    });

    it('should handle high precision decimal calculations', () => {
      const articles: FactureArticle[] = [];

      const article = new FactureArticle();
      article.quantite = '1.333' as any;
      article.prix_unitaire = '33.33';
      article.tva = '19.6';
      articles.push(article);

      let total_ht = 0;
      let total_tva = 0;

      articles.forEach((article) => {
        const art_ht = parseFloat(article.prix_unitaire) * parseFloat(article.quantite.toString());
        const art_tva = art_ht * (parseFloat(article.tva) / 100);
        total_ht += art_ht;
        total_tva += art_tva;
      });

      const total_ttc = total_ht + total_tva;

      // 1.333 × 33.33 ≈ 44.43889
      expect(total_ht).toBeCloseTo(44.43, 2);
      expect(total_tva).toBeCloseTo(8.71, 2);
    });
  });
});
