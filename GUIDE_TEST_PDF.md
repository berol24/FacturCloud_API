# Guide pour tester la table PDF

## Problème résolu
La table PDF ne se remplissait pas car la relation `factureArticles.article` n'était pas chargée dans la méthode `findOne()`.

## Modifications apportées

1. **Correction de `findOne()` dans `facture.service.ts`** :
   - Ajout de la relation `'factureArticles.article'` pour charger l'unité de chaque article

2. **Amélioration de la génération PDF dans `facture.controller.ts`** :
   - Ajout de logs pour déboguer le chargement des articles
   - Affichage de l'unité depuis `article.unite`
   - Message si aucun article n'est trouvé
   - Formatage correct des nombres sans "/"

## Comment tester

### Étape 1 : Vérifier que la facture a des articles

1. Créer ou modifier une facture avec des articles
2. S'assurer que chaque article a :
   - Une description
   - Une quantité
   - Un prix unitaire
   - Une TVA
   - (Optionnel) Un article lié avec une unité

### Étape 2 : Publier la facture

```bash
POST http://localhost:3000/invoices/{id}/publish
Headers:
  Authorization: Bearer {votre_token}
```

**Important** : La facture doit être publiée (`etat = 'publie'`) pour pouvoir télécharger le PDF.

### Étape 3 : Télécharger le PDF

#### Option A : Via l'API (curl ou Postman)

```bash
GET http://localhost:3000/invoices/{id}/pdf
Headers:
  Authorization: Bearer {votre_token}
```

#### Option B : Via le navigateur

1. Se connecter à l'application
2. Aller sur la page de détail de la facture
3. Cliquer sur "Télécharger PDF" (si le bouton existe)
4. Ou ouvrir directement : `http://localhost:3000/invoices/{id}/pdf`

### Étape 4 : Vérifier les logs

Dans la console du backend, vous devriez voir :

```
[PDF] 📦 Articles chargés: X
[PDF] 📋 Détail du premier article: { ... }
[PDF] 🔍 Génération du tableau avec X articles
[PDF] 📝 Article: { desc, qty, price, tva, totalHT, unite }
```

### Étape 5 : Vérifier le PDF généré

Le PDF doit contenir :

1. **En-tête du tableau** :
   - Libellé
   - Unité
   - Quantité
   - Prix u. HT
   - TVA
   - Total HT

2. **Lignes d'articles** :
   - Description de l'article
   - Unité (depuis `article.unite` ou "unité" par défaut)
   - Quantité
   - Prix unitaire formaté (ex: "785,00 €")
   - TVA en pourcentage (ex: "20.00 %")
   - Total HT formaté (ex: "12 560,00 €")

3. **Totaux en bas** :
   - Total HT
   - TVA
   - Total TTC

## Dépannage

### Si la table est vide

1. Vérifier que la facture a bien des `factureArticles` :
   ```sql
   SELECT * FROM FactureArticle WHERE factureId = {id};
   ```

2. Vérifier les logs du backend pour voir si les articles sont chargés

3. Vérifier que la relation est bien chargée dans `findOne()`

### Si les unités ne s'affichent pas

1. Vérifier que les articles sont liés à la table `Article` :
   ```sql
   SELECT fa.*, a.unite 
   FROM FactureArticle fa 
   LEFT JOIN Article a ON fa.articleId = a.id 
   WHERE fa.factureId = {id};
   ```

2. Si `articleId` est NULL, l'unité par défaut "unité" sera utilisée

### Si les montants ont un "/" au lieu d'espaces

1. Vérifier que `formatEuro()` utilise bien le formatage manuel
2. Les nombres doivent être formatés comme : "12 560,00 €" et non "12/560,00 €"

## Exemple de test complet

```bash
# 1. Créer une facture avec articles
POST http://localhost:3000/invoices
{
  "numero_facture": "FACT-TEST-001",
  "type": "facture",
  "date_emission": "2026-01-05",
  "clientId": 1,
  "articles": [
    {
      "description": "Téléphones",
      "quantite": "13",
      "prix_unitaire": "78.00",
      "tva": "20"
    }
  ]
}

# 2. Publier la facture
POST http://localhost:3000/invoices/{id}/publish

# 3. Télécharger le PDF
GET http://localhost:3000/invoices/{id}/pdf
```

## Notes importantes

- La facture **doit être publiée** pour télécharger le PDF
- Les articles doivent être chargés avec la relation `factureArticles.article` pour avoir l'unité
- Le formatage des nombres utilise des espaces pour les milliers et des virgules pour les décimales (format français)

