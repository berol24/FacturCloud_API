# 📋 Guide : Historique des Articles et Conditions de Facture

## 🔍 Problème 1 : Historique des Articles ne fonctionne pas

### Vérifications à faire :

1. **Vérifier que l'historique est créé en base de données :**
```sql
SELECT * FROM HistoriqueArticle ORDER BY date DESC LIMIT 10;
```

2. **Vérifier que les articles ont bien un userId lors de la création :**
   - Va sur Swagger : `POST /articles`
   - Crée un article avec un token JWT valide
   - Vérifie les logs du backend : tu devrais voir `[HISTORIQUE ARTICLE] ✅ ...`

3. **Tester l'endpoint directement :**
```bash
# Voir tout l'historique
GET http://localhost:3000/articles/historique

# Voir l'historique d'un article spécifique
GET http://localhost:3000/articles/1/historique
```

### Solutions possibles :

**Si l'historique n'est pas créé :**
- Vérifie que tu es bien authentifié (token JWT valide)
- Vérifie les logs du backend pour voir les erreurs
- Vérifie que la table `HistoriqueArticle` existe en BDD

**Si l'historique est créé mais pas visible :**
- Vérifie que le frontend appelle bien `/articles/historique`
- Ouvre la console du navigateur pour voir les erreurs
- Vérifie que la réponse de l'API contient bien des données

---

## 📄 Problème 2 : Comment remplir les Conditions dans la base de données

### Méthode 1 : Via Swagger (Recommandé)

1. **Ouvre Swagger** : `http://localhost:3000/api`

2. **Trouve l'endpoint** : `POST /invoices/{id}/conditions`

3. **Remplis les champs :**
   - `id` : L'ID de la facture (ex: 15)
   - Body :
   ```json
   {
     "description": "Paiement à 30 jours fin de mois. Escompte de 2% pour paiement anticipé."
   }
   ```

4. **Exemples de conditions :**

   **Conditions de paiement :**
   ```json
   {
     "description": "Paiement à 30 jours fin de mois. Escompte de 2% pour paiement anticipé."
   }
   ```

   **Conditions de livraison :**
   ```json
   {
     "description": "Livraison franco de port à partir de 500€ HT. Délai de livraison : 5-7 jours ouvrés."
   }
   ```

   **Pénalités de retard :**
   ```json
   {
     "description": "En cas de retard de paiement, des pénalités de 3 fois le taux légal seront appliquées."
   }
   ```

### Méthode 2 : Via SQL (Directement en base)

```sql
-- Voir les factures disponibles
SELECT id, numero_facture, total_ttc FROM Facture ORDER BY id DESC LIMIT 5;

-- Ajouter une condition à une facture (remplace 15 par l'ID de ta facture)
INSERT INTO Conditions (factureId, description)
VALUES (15, 'Paiement à 30 jours fin de mois. Escompte de 2% pour paiement anticipé.');

-- Voir les conditions d'une facture
SELECT * FROM Conditions WHERE factureId = 15;
```

### Méthode 3 : Via le Frontend (À implémenter)

Actuellement, il n'y a pas d'interface frontend pour ajouter des conditions. Tu peux :
- Utiliser Swagger pour l'instant
- Ou ajouter un formulaire dans `invoice-detail.component.ts`

---

## 🧪 Tests à faire

### Test Historique Articles :

1. **Créer un article :**
   ```bash
   POST /articles
   {
     "nom": "Test Article",
     "code": "TEST-001",
     "unite": "unite",
     "prix_unitaire": 100,
     "tva": 20,
     "actif": true,
     "clientId": 1
   }
   ```

2. **Vérifier l'historique :**
   ```bash
   GET /articles/historique
   ```
   Tu devrais voir : `Article "Test Article" créé`

3. **Modifier l'article :**
   ```bash
   PUT /articles/1
   {
     "nom": "Test Article Modifié"
   }
   ```

4. **Vérifier l'historique à nouveau :**
   Tu devrais voir : `Modifications: Nom: "Test Article" → "Test Article Modifié"`

### Test Conditions :

1. **Créer une facture** (si tu n'en as pas)

2. **Ajouter une condition :**
   ```bash
   POST /invoices/15/conditions
   {
     "description": "Paiement à 30 jours fin de mois"
   }
   ```

3. **Vérifier les conditions :**
   ```bash
   GET /invoices/15/conditions
   ```

---

## 🔧 Dépannage

### Si l'historique ne s'enregistre pas :

1. **Vérifie les logs du backend :**
   - Tu devrais voir `[HISTORIQUE ARTICLE] ✅ ...`
   - Si tu vois `[HISTORIQUE ARTICLE] ❌ ...`, il y a une erreur

2. **Vérifie la base de données :**
   ```sql
   SELECT COUNT(*) FROM HistoriqueArticle;
   ```

3. **Vérifie que l'article existe :**
   ```sql
   SELECT * FROM Article WHERE id = 1;
   ```

### Si les conditions ne s'enregistrent pas :

1. **Vérifie que la facture existe :**
   ```sql
   SELECT * FROM Facture WHERE id = 15;
   ```

2. **Vérifie les logs du backend** lors de l'appel POST

3. **Vérifie la structure de la table :**
   ```sql
   DESCRIBE Conditions;
   ```

---

## 📝 Notes importantes

- **Historique** : S'enregistre automatiquement lors de création/modification/suppression d'articles
- **Conditions** : Doivent être ajoutées manuellement via l'API ou SQL
- **Sécurité** : Les deux fonctionnent avec l'authentification JWT

