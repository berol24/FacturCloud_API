# Comment la table PDF se remplit

## ✅ OUI, la table PDF se remplit automatiquement !

La table PDF se remplit **automatiquement** lors de la génération du PDF, **peu importe l'état de la facture** (brouillon, finalisée, ou publiée).

## Comment ça fonctionne

### 1. Chargement des articles

Quand vous appelez `GET /invoices/{id}/pdf`, le système :

1. **Charge la facture** avec toutes ses relations :
   ```typescript
   invoice = await this.service.findOne(invoiceId);
   // ou
   invoice = await this.service.findByNumeroFacture(numeroFacture);
   ```

2. **Vérifie que les articles sont chargés** :
   - Si `factureArticles` est vide → recharge la facture
   - Si la relation `article` n'est pas chargée → recharge la facture

3. **Récupère tous les `factureArticles`** de la facture :
   ```typescript
   const articles = invoice.factureArticles || [];
   ```

### 2. Génération de la table

Pour chaque article dans `factureArticles`, le PDF génère une ligne avec :

- **Libellé** : `article.description` ou `article.article.nom`
- **Unité** : `article.article.unite` ou "unité" par défaut
- **Quantité** : `article.quantite`
- **Prix u. HT** : `article.prix_unitaire` (formaté)
- **TVA** : `article.tva` en pourcentage
- **Total HT** : `quantite * prix_unitaire` (formaté)

### 3. Code de génération

```typescript
// Lignes 630-680 dans facture.controller.ts
const articles = invoice.factureArticles || [];

for (const article of articles) {
  const desc = article.description || article.article?.nom || 'Article';
  const qty = Number(article.quantite) || 1;
  const price = Number(article.prix_unitaire) || 0;
  const tva = Number(article.tva) || 20;
  const totalHT = qty * price;
  const unite = article.article?.unite || 'unité';
  
  // Génération de la ligne dans le PDF
  doc.text(desc, colLibelle, currentY);
  doc.text(unite, colUnite, currentY);
  doc.text(qty.toString(), colQte, currentY);
  doc.text(formatEuro(price), colPrixHT, currentY);
  doc.text(`${tva} %`, colTVA, currentY);
  doc.text(formatEuro(totalHT), colTotalHT, currentY);
}
```

## Conditions pour que la table se remplisse

### ✅ La facture doit avoir des articles

La facture doit avoir au moins un `FactureArticle` enregistré en base de données :

```sql
SELECT * FROM FactureArticle WHERE factureId = {id};
```

### ✅ Les articles doivent être chargés avec la relation

La méthode `findOne()` et `findByNumeroFacture()` chargent automatiquement :
- `factureArticles` (les lignes de la facture)
- `factureArticles.article` (l'article lié pour récupérer l'unité)

## Vérification

### 1. Vérifier dans les logs

Quand vous générez le PDF, vous devriez voir dans la console :

```
[PDF] 📦 Articles chargés: 3
[PDF] 📋 Détail du premier article: {
  id: 1,
  description: "Téléphones",
  quantite: 13,
  prix_unitaire: "78.00",
  article: { id: 5, nom: "Téléphones", unite: "unité" }
}
[PDF] 🔍 Génération du tableau avec 3 articles
[PDF] 📝 Article: { desc: "Téléphones", qty: 13, price: 78, tva: 20, totalHT: 1014, unite: "unité" }
```

### 2. Vérifier dans la base de données

```sql
-- Vérifier que la facture a des articles
SELECT 
  f.id as facture_id,
  f.numero_facture,
  fa.id as article_id,
  fa.description,
  fa.quantite,
  fa.prix_unitaire,
  a.unite
FROM Facture f
LEFT JOIN FactureArticle fa ON fa.factureId = f.id
LEFT JOIN Article a ON a.id = fa.articleId
WHERE f.id = {id};
```

### 3. Tester le PDF

```bash
# 1. Générer le PDF
GET http://localhost:3000/invoices/{id}/pdf
Headers: Authorization: Bearer {token}

# 2. Ouvrir le PDF téléchargé
# 3. Vérifier que la table contient tous les articles
```

## Problèmes possibles

### ❌ La table est vide

**Cause** : La facture n'a pas de `factureArticles` en base de données.

**Solution** :
1. Vérifier que la facture a bien des articles :
   ```sql
   SELECT COUNT(*) FROM FactureArticle WHERE factureId = {id};
   ```
2. Si 0, ajouter des articles à la facture via l'API ou l'interface

### ❌ Les unités ne s'affichent pas

**Cause** : Les articles ne sont pas liés à la table `Article` (`articleId` est NULL).

**Solution** :
1. Vérifier les liens :
   ```sql
   SELECT fa.id, fa.articleId, a.unite 
   FROM FactureArticle fa 
   LEFT JOIN Article a ON fa.articleId = a.id 
   WHERE fa.factureId = {id};
   ```
2. Si `articleId` est NULL, l'unité par défaut "unité" sera utilisée

### ❌ Les montants ont un "/" au lieu d'espaces

**Cause** : Problème de formatage (déjà corrigé).

**Solution** : La fonction `formatEuro()` utilise maintenant un formatage manuel qui évite ce problème.

## Résumé

✅ **La table PDF se remplit automatiquement** lors de la génération du PDF  
✅ **Pas besoin de publier** la facture pour que la table se remplisse  
✅ **Les articles sont chargés** depuis la table `FactureArticle`  
✅ **L'unité est récupérée** depuis la table `Article` si l'article est lié  
✅ **Le formatage est correct** (espaces pour milliers, virgule pour décimales)

La table se remplit **automatiquement** dès que vous générez le PDF, à condition que la facture ait des articles en base de données !

