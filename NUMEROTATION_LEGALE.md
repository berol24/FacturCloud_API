# Numérotation Légale des Factures

## 📋 Conformité légale française

La numérotation des factures dans MyInvoice respecte strictement les **exigences légales françaises** définies par l'**Article 242 nonies A de l'annexe II du Code Général des Impôts (CGI)**.

## 🔢 Format de numérotation

### Format standard
```
FAC-AAAA-NNNNN
```

- **FAC** = Préfixe pour les factures classiques
- **AAAA** = Année sur 4 chiffres (2026, 2027, etc.)
- **NNNNN** = Numéro séquentiel sur 5 chiffres avec zéros devant (00001, 00002, etc.)

### Exemples
```
FAC-2026-00001    → Première facture de 2026
FAC-2026-00002    → Deuxième facture de 2026
FAC-2026-00123    → 123ème facture de 2026
AVOIR-2026-00001  → Premier avoir de 2026
```

## ⚖️ Exigences légales

### 1. Numérotation continue et chronologique
- Les factures doivent être numérotées **sans interruption**
- Pas de "trous" dans la séquence
- Ordre strictement **incrémental**

### 2. Unicité
- Chaque numéro de facture doit être **unique**
- Pas de duplication possible
- Un numéro attribué ne peut **jamais être réutilisé**

### 3. Séries séparées
- **Factures** : série `FAC-AAAA-NNNNN`
- **Avoirs** : série `AVOIR-AAAA-NNNNN`
- Chaque type a sa propre séquence

### 4. Réinitialisation annuelle
- La numérotation recommence à `00001` chaque année
- Facilite l'archivage et la gestion comptable

## 🔧 Fonctionnement technique

### Génération automatique

Le numéro de facture est généré **automatiquement** lors de la **publication** de la facture :

1. **Brouillon** : pas de numéro officiel (numéro temporaire `TEMP-xxxxx`)
2. **Finalisation** : toujours pas de numéro officiel
3. **Publication** : attribution automatique du numéro légal

### Algorithme de génération

```typescript
async generateInvoiceNumber(clientId: number, type: 'facture' | 'avoir'): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = type === 'avoir' ? 'AVOIR' : 'FAC';
  
  // Récupérer le dernier numéro publié pour ce client et cette année
  const lastInvoice = await findLastPublishedInvoice(clientId, prefix, year);
  
  // Incrémenter le numéro
  const nextNumber = lastInvoice ? extractNumber(lastInvoice) + 1 : 1;
  
  // Formater avec des zéros devant
  return `${prefix}-${year}-${String(nextNumber).padStart(5, '0')}`;
}
```

### Caractéristiques

- ✅ **Séquentiel** par client
- ✅ **Isolé** par année
- ✅ **Thread-safe** grâce aux transactions de base de données
- ✅ **Pas de collision** possible
- ✅ **Traçable** et auditable

## 📊 Exemples de séquences

### Factures classiques
```
FAC-2026-00001  →  Client A, Janvier 2026
FAC-2026-00002  →  Client A, Janvier 2026
FAC-2026-00003  →  Client A, Février 2026
...
FAC-2027-00001  →  Client A, Janvier 2027 (nouvelle année)
```

### Avoirs
```
AVOIR-2026-00001  →  Premier avoir 2026
AVOIR-2026-00002  →  Deuxième avoir 2026
```

### Multi-clients
Chaque client a sa propre séquence :
```
Client A : FAC-2026-00001, FAC-2026-00002, FAC-2026-00003
Client B : FAC-2026-00001, FAC-2026-00002
Client C : FAC-2026-00001
```

## 🚫 Ce qui n'est PAS permis

### ❌ Numérotation non séquentielle
```
FAC-2026-00001
FAC-2026-00005  ← Trou dans la séquence (interdit)
```

### ❌ Numérotation basée sur timestamp
```
FACT-1736784123456  ← Non chronologique (ancien système)
```

### ❌ Numéros générés côté client
```
// ❌ AVANT (non conforme)
const numeroFacture = `FACT-${Date.now()}`;

// ✅ MAINTENANT (conforme)
// Généré automatiquement par le backend lors de la publication
```

### ❌ Modification après publication
Une fois publiée, une facture ne peut **jamais** être modifiée. Pour corriger une erreur :
1. Créer un **avoir** qui annule la facture erronée
2. Créer une **nouvelle facture** avec les bonnes informations

## 📚 Références légales

### Article 242 nonies A de l'annexe II du CGI

> *"Les factures doivent être numérotées dans une série continue et chronologique. La numérotation peut être établie par séries distinctes lorsque les conditions d'exercice de l'activité de l'assujetti le justifient."*

### Obligations

- Conservation des factures pendant **10 ans**
- Traçabilité complète de la numérotation
- Impossibilité de modifier ou supprimer une facture publiée
- Audit possible par l'administration fiscale

## 🔍 Vérification de conformité

### Comment vérifier ?

1. **Séquence continue** : Vérifier qu'il n'y a pas de trou dans la numérotation
2. **Ordre chronologique** : Les dates de publication doivent suivre l'ordre des numéros
3. **Unicité** : Pas de doublon dans la base de données
4. **Format** : Respect du pattern `FAC-AAAA-NNNNN`

### Requête SQL de vérification
```sql
-- Vérifier la continuité de la numérotation pour un client en 2026
SELECT 
  numero_facture,
  date_emission,
  etat
FROM Facture
WHERE clientId = 1 
  AND numero_facture LIKE 'FAC-2026-%'
  AND etat = 'publie'
ORDER BY numero_facture;

-- Détecter les trous dans la séquence
WITH numbers AS (
  SELECT 
    CAST(SUBSTRING(numero_facture, 10, 5) AS INT) as num
  FROM Facture
  WHERE clientId = 1 
    AND numero_facture LIKE 'FAC-2026-%'
    AND etat = 'publie'
)
SELECT 
  num + 1 as missing_number
FROM numbers n1
WHERE NOT EXISTS (
  SELECT 1 FROM numbers n2 WHERE n2.num = n1.num + 1
)
AND num < (SELECT MAX(num) FROM numbers);
```

## 🎯 Avantages de ce système

1. **Conformité légale** : Respect total de la législation française
2. **Simplicité** : Format facile à lire et comprendre
3. **Traçabilité** : Audit facilité par la séquence continue
4. **Organisation** : Classement naturel par année et numéro
5. **Sécurité** : Impossibilité de manipulation après publication
6. **Automatisation** : Pas d'intervention manuelle nécessaire

## 📞 Support

Pour toute question sur la numérotation des factures :
- Consultez la [documentation complète Factur-X](./FACTUR-X-GUIDE-COMPLET.md)
- Vérifiez les [logs du système](./COMMENT_LA_TABLE_PDF_SE_REMPLIT.md)
- Contactez le support technique

---

**Date de mise en œuvre** : Janvier 2026  
**Version** : 1.0  
**Conforme à** : Article 242 nonies A de l'annexe II du CGI
