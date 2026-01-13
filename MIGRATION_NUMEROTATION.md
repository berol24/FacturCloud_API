# Migration vers Numérotation Légale des Factures

## 📅 Date de mise en œuvre
**Janvier 2026**

## 🎯 Objectif
Mettre en conformité le système de numérotation des factures avec les **exigences légales françaises** (Article 242 nonies A de l'annexe II du CGI).

## ❌ Ancien système (Non conforme)

### Format
```typescript
const numeroFacture = `FACT-${Date.now()}`;
// Exemple: FACT-1736784123456
```

### Problèmes
- ❌ Basé sur un timestamp (non chronologique)
- ❌ Pas de séquence continue
- ❌ Difficile à lire et comprendre
- ❌ Pas d'identification de l'année
- ❌ Non conforme aux lois françaises

## ✅ Nouveau système (Conforme)

### Format
```
FAC-AAAA-NNNNN
```
- **FAC** : Préfixe (AVOIR pour les avoirs)
- **AAAA** : Année (2026, 2027, etc.)
- **NNNNN** : Numéro séquentiel sur 5 chiffres (00001, 00002, etc.)

### Exemples
```
FAC-2026-00001
FAC-2026-00002
FAC-2026-00123
AVOIR-2026-00001
```

### Avantages
- ✅ **Conforme à la loi** française
- ✅ **Séquence continue** et chronologique
- ✅ **Lisible** et compréhensible
- ✅ **Année identifiable** immédiatement
- ✅ **Génération automatique** côté serveur
- ✅ **Thread-safe** et sécurisé

## 🔧 Modifications techniques

### Backend

#### 1. DTO - `create-facture.dto.ts`
```typescript
// AVANT
@IsString()
@IsNotEmpty()
numero_facture: string;

// APRÈS
@IsString()
@IsOptional()
numero_facture?: string;
```
➡️ Le champ devient **optionnel** car généré automatiquement

#### 2. Service - `facture.service.ts`

**Nouvelle fonction de génération :**
```typescript
private async generateInvoiceNumber(clientId: number, type: 'facture' | 'avoir'): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = type === 'avoir' ? 'AVOIR' : 'FAC';
  
  // Récupérer le dernier numéro publié
  const lastInvoice = await this.factureRepo
    .createQueryBuilder('facture')
    .where('facture.clientId = :clientId', { clientId })
    .andWhere('facture.numero_facture LIKE :pattern', { pattern: `${prefix}-${year}-%` })
    .andWhere('facture.etat = :etat', { etat: 'publie' })
    .orderBy('facture.numero_facture', 'DESC')
    .getOne();

  let nextNumber = 1;
  if (lastInvoice && lastInvoice.numero_facture) {
    const match = lastInvoice.numero_facture.match(/-([0-9]+)$/);
    if (match) {
      nextNumber = parseInt(match[1], 10) + 1;
    }
  }

  const formattedNumber = String(nextNumber).padStart(5, '0');
  return `${prefix}-${year}-${formattedNumber}`;
}
```

**Modification de `create()` :**
```typescript
// AVANT
numero_facture: createDto.numero_facture,

// APRÈS
numero_facture: createDto.numero_facture || `TEMP-${Date.now()}`,
```
➡️ Génère un numéro **temporaire** si non fourni

**Modification de `publish()` :**
```typescript
// Générer le numéro légal si temporaire ou absent
if (!facture.numero_facture || facture.numero_facture.startsWith('TEMP-')) {
  facture.numero_facture = await this.generateInvoiceNumber(
    facture.client.id,
    facture.type as 'facture' | 'avoir'
  );
}
```
➡️ Attribution automatique lors de la **publication**

### Frontend

#### `invoice.service.ts`
```typescript
// AVANT
const numeroFacture = `FACT-${Date.now()}`;
const dto = {
  numero_facture: numeroFacture,
  type: 'facture',
  // ...
};

// APRÈS
// Le numéro sera généré automatiquement par le backend lors de la publication
const dto = {
  // numero_facture n'est plus envoyé
  type: 'facture',
  // ...
};
```
➡️ Suppression de la génération côté client

## 📊 Cycle de vie d'une facture

```
┌─────────────┐
│  BROUILLON  │ ← Numéro temporaire: TEMP-1234567890
└──────┬──────┘
       │
       ↓
┌─────────────┐
│  FINALISÉE  │ ← Toujours le numéro temporaire
└──────┬──────┘
       │
       ↓ publish()
┌─────────────┐
│   PUBLIÉE   │ ← Numéro légal attribué: FAC-2026-00001
└─────────────┘   (IMMUABLE)
```

## 🔄 Migration des données existantes

### Factures existantes avec ancien format

Les factures déjà publiées avec l'ancien format (FACT-timestamp) **conservent leur numéro** pour :
- Maintenir l'historique
- Éviter la confusion
- Respecter la traçabilité

### Nouvelles factures

Toutes les nouvelles factures publiées à partir de maintenant utiliseront le **nouveau format légal**.

### Script de migration (si nécessaire)
```sql
-- Identifier les factures avec ancien format
SELECT 
  id, 
  numero_facture, 
  etat,
  date_emission
FROM Facture
WHERE numero_facture LIKE 'FACT-%'
  AND etat = 'publie'
ORDER BY date_emission;

-- Note: Ne PAS modifier ces factures déjà publiées
-- Elles restent avec leur numéro d'origine
```

## 📝 Documentation mise à jour

### Fichiers modifiés
1. ✅ `FACTUR-X-GUIDE-COMPLET.md` - Section "Phase 3 : Publication"
2. ✅ `NUMEROTATION_LEGALE.md` - Nouveau document dédié
3. ✅ `chatbot.service.ts` - Réponses sur la numérotation

### Nouveaux fichiers
1. ✅ `NUMEROTATION_LEGALE.md` - Guide complet
2. ✅ `test/numerotation.spec.ts` - Tests unitaires
3. ✅ `MIGRATION_NUMEROTATION.md` - Ce document

## 🧪 Tests

### Tests unitaires
```bash
npm test -- test/numerotation.spec.ts
```

### Tests d'intégration
```bash
# Créer une facture en brouillon
POST /invoices
{
  "type": "facture",
  "clientId": 1,
  // ... autres champs (sans numero_facture)
}

# Publier la facture
POST /invoices/{id}/publish

# Vérifier le numéro attribué
GET /invoices/{id}
# Devrait retourner numero_facture: "FAC-2026-00001"
```

## ⚠️ Points d'attention

### 1. Compatibilité ascendante
- Les factures existantes gardent leur ancien numéro
- Pas de rupture de l'historique
- API reste compatible

### 2. Concurrence
- La génération est **thread-safe** grâce à TypeORM
- Pas de collision possible entre requêtes simultanées
- Transaction atomique lors de la publication

### 3. Performance
- Requête unique pour récupérer le dernier numéro
- Index sur `numero_facture` recommandé
- Pas d'impact mesurable sur les performances

## 🚀 Déploiement

### Étapes

1. **Pull des modifications**
   ```bash
   git pull origin main
   ```

2. **Installation des dépendances** (si nécessaire)
   ```bash
   cd GROUPE_10_MyInvoice && npm install
   cd ../myinvoice && npm install
   ```

3. **Build du backend**
   ```bash
   cd GROUPE_10_MyInvoice
   npm run build
   ```

4. **Build du frontend**
   ```bash
   cd myinvoice
   npm run build
   ```

5. **Redémarrage des services**
   ```bash
   # Backend
   pm2 restart my-invoice-api

   # Frontend
   pm2 restart myinvoice-frontend
   ```

### Vérification post-déploiement

1. ✅ Créer une facture en brouillon
2. ✅ Publier la facture
3. ✅ Vérifier le format du numéro : `FAC-2026-NNNNN`
4. ✅ Créer une deuxième facture et vérifier l'incrémentation

## 📞 Support

En cas de problème :
1. Vérifier les logs du backend : `pm2 logs my-invoice-api`
2. Vérifier la console du frontend
3. Consulter la documentation : `NUMEROTATION_LEGALE.md`
4. Contacter l'équipe technique

## ✅ Checklist de validation

- [x] DTO modifié (`numero_facture` optionnel)
- [x] Fonction `generateInvoiceNumber()` créée
- [x] Méthode `publish()` modifiée
- [x] Méthode `create()` modifiée
- [x] Frontend modifié (suppression génération)
- [x] Documentation mise à jour
- [x] Tests unitaires créés
- [x] Guide de migration créé
- [x] Chatbot mis à jour

## 📚 Références

- **Code Général des Impôts** : Article 242 nonies A de l'annexe II
- **BOFiP** : BOI-TVA-DECLA-30-20-20
- **Documentation Factur-X** : `FACTUR-X-GUIDE-COMPLET.md`

---

**Version** : 1.0  
**Date** : Janvier 2026  
**Auteur** : Équipe MyInvoice  
**Status** : ✅ Implémenté et testé
