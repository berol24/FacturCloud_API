# Scénario de Gestion des Paiements - Système MyInvoice

## Vue d'ensemble

Le système de gestion des paiements permet de suivre les paiements reçus pour chaque facture publiée. Il met à jour automatiquement l'état de paiement de la facture (`non_paye`, `partiellement_paye`, `paye`) en fonction du montant total payé.

---

## Scénario Complet : Facture de 3 840€ TTC

### Contexte initial

**Facture FAC-2026-00001**
- **Client** : Startup Innovante SARL
- **Montant total TTC** : 3 840,00 €
- **Date d'émission** : 15/01/2026
- **Date de publication** : 15/01/2026
- **État initial** : `publie`
- **Statut de paiement initial** : `non_paye`
- **Montant restant** : 3 840,00 €

---

## Étape 1 : Consultation de la facture publiée

### 1.1 Accès à la facture
- L'utilisateur ouvre la facture FAC-2026-00001 depuis la liste des factures
- La facture est au statut "publié"
- La section "Gestion des paiements" apparaît automatiquement

### 1.2 Affichage initial
**Informations affichées :**
```
Statut de paiement: Non payé (rouge)
Total TTC: 3 840,00 €
Total payé: 0,00 € (vert)
Montant restant: 3 840,00 € (rouge)
Date de paiement complet: -
```

**Table des paiements :**
- Aucun paiement enregistré

---

## Étape 2 : Premier paiement partiel (1 500€)

### 2.1 Enregistrement du paiement
L'utilisateur clique sur "+ Enregistrer un paiement" et remplit le formulaire :

**Formulaire :**
- Date du paiement : `20/01/2026`
- Montant : `1 500,00 €`
- Moyen de paiement : `Virement bancaire`
- Référence : `VIR-2026-001`

### 2.2 Validation
- L'utilisateur clique sur "Enregistrer"
- Le système vérifie que le montant (1 500€) ≤ montant restant (3 840€) ✅
- Le paiement est créé dans la table `Paiement`

### 2.3 Mise à jour automatique

**Table Paiement :**
```sql
INSERT INTO Paiement (factureId, date, moyen, montant, reference)
VALUES (1, '2026-01-20', 'virement', 1500.00, 'VIR-2026-001');
```

**Calcul automatique :**
- Total payé : 1 500,00 €
- Montant restant : 3 840,00 € - 1 500,00 € = **2 340,00 €**
- Statut de paiement : `partiellement_paye` (car 1 500€ < 3 840€)

**Table Facture mise à jour :**
```sql
UPDATE Facture 
SET paid_status = 'partiellement_paye',
    paid_date = NULL
WHERE id = 1;
```

### 2.4 Affichage après le premier paiement
**Informations affichées :**
```
Statut de paiement: Partiellement payé (jaune)
Total TTC: 3 840,00 €
Total payé: 1 500,00 € (vert)
Montant restant: 2 340,00 € (rouge)
Date de paiement complet: -
```

**Table des paiements :**
| Date | Montant | Moyen | Référence |
|------|---------|-------|-----------|
| 20/01/2026 | 1 500,00 € | Virement bancaire | VIR-2026-001 |

---

## Étape 3 : Deuxième paiement partiel (1 000€)

### 3.1 Enregistrement du deuxième paiement
**Formulaire :**
- Date du paiement : `25/01/2026`
- Montant : `1 000,00 €`
- Moyen de paiement : `Chèque`
- Référence : `CHQ-2026-045`

### 3.2 Mise à jour automatique

**Table Paiement :**
```sql
INSERT INTO Paiement (factureId, date, moyen, montant, reference)
VALUES (1, '2026-01-25', 'cheque', 1000.00, 'CHQ-2026-045');
```

**Calcul automatique :**
- Total payé : 1 500,00 € + 1 000,00 € = **2 500,00 €**
- Montant restant : 3 840,00 € - 2 500,00 € = **1 340,00 €**
- Statut de paiement : `partiellement_paye` (car 2 500€ < 3 840€)

### 3.3 Affichage après le deuxième paiement
**Informations affichées :**
```
Statut de paiement: Partiellement payé (jaune)
Total TTC: 3 840,00 €
Total payé: 2 500,00 € (vert)
Montant restant: 1 340,00 € (rouge)
Date de paiement complet: -
```

**Table des paiements :**
| Date | Montant | Moyen | Référence |
|------|---------|-------|-----------|
| 25/01/2026 | 1 000,00 € | Chèque | CHQ-2026-045 |
| 20/01/2026 | 1 500,00 € | Virement bancaire | VIR-2026-001 |

---

## Étape 4 : Paiement final (1 340€)

### 4.1 Enregistrement du paiement final
**Formulaire :**
- Date du paiement : `30/01/2026`
- Montant : `1 340,00 €`
- Moyen de paiement : `Virement bancaire`
- Référence : `VIR-2026-002`

### 4.2 Mise à jour automatique

**Table Paiement :**
```sql
INSERT INTO Paiement (factureId, date, moyen, montant, reference)
VALUES (1, '2026-01-30', 'virement', 1340.00, 'VIR-2026-002');
```

**Calcul automatique :**
- Total payé : 2 500,00 € + 1 340,00 € = **3 840,00 €**
- Montant restant : 3 840,00 € - 3 840,00 € = **0,00 €**
- Statut de paiement : `paye` (car 3 840€ ≥ 3 840€)
- Date de paiement complet : `30/01/2026` (date du dernier paiement)

**Table Facture mise à jour :**
```sql
UPDATE Facture 
SET paid_status = 'paye',
    paid_date = '2026-01-30'
WHERE id = 1;
```

### 4.3 Affichage après le paiement final
**Informations affichées :**
```
Statut de paiement: Payé (vert)
Total TTC: 3 840,00 €
Total payé: 3 840,00 € (vert)
Montant restant: 0,00 € (vert)
Date de paiement complet: 30 janvier 2026
```

**Table des paiements :**
| Date | Montant | Moyen | Référence |
|------|---------|-------|-----------|
| 30/01/2026 | 1 340,00 € | Virement bancaire | VIR-2026-002 |
| 25/01/2026 | 1 000,00 € | Chèque | CHQ-2026-045 |
| 20/01/2026 | 1 500,00 € | Virement bancaire | VIR-2026-001 |

**Bouton "Enregistrer un paiement" :**
- Désactivé (facture entièrement payée)

---

## Étape 5 : Suppression d'un paiement (cas d'erreur)

### 5.1 Suppression du dernier paiement
L'utilisateur clique sur "×" à côté du paiement du 30/01/2026

### 5.2 Mise à jour automatique

**Table Paiement :**
```sql
DELETE FROM Paiement WHERE id = 3;
```

**Recalcul automatique :**
- Total payé : 3 840,00 € - 1 340,00 € = **2 500,00 €**
- Montant restant : 3 840,00 € - 2 500,00 € = **1 340,00 €**
- Statut de paiement : `partiellement_paye`
- Date de paiement complet : `NULL`

**Table Facture mise à jour :**
```sql
UPDATE Facture 
SET paid_status = 'partiellement_paye',
    paid_date = NULL
WHERE id = 1;
```

### 5.3 Affichage après suppression
**Informations affichées :**
```
Statut de paiement: Partiellement payé (jaune)
Total TTC: 3 840,00 €
Total payé: 2 500,00 € (vert)
Montant restant: 1 340,00 € (rouge)
Date de paiement complet: -
```

---

## Règles de fonctionnement

### Calcul automatique du statut

Le système calcule automatiquement le statut de paiement selon ces règles :

1. **`non_paye`** :
   - Si `total_paye` = 0
   - `paid_date` = `NULL`

2. **`partiellement_paye`** :
   - Si `0 < total_paye < total_ttc`
   - `paid_date` = `NULL`

3. **`paye`** :
   - Si `total_paye ≥ total_ttc`
   - `paid_date` = date du dernier paiement

### Validation des paiements

- Le montant d'un paiement ne peut pas dépasser le montant restant
- Si un paiement dépasse le montant restant, une erreur est retournée
- Le système empêche les paiements négatifs ou nuls

### Montant restant

Le montant restant est calculé dynamiquement :
```
montant_restant = total_ttc - SUM(montant des paiements)
```

Ce montant est affiché en temps réel dans l'interface et mis à jour automatiquement après chaque ajout/suppression de paiement.

---

## Cas limites

### Cas 1 : Paiement supérieur au montant restant
**Tentative :** Enregistrer un paiement de 2 000€ alors qu'il reste 1 340€
**Résultat :** ❌ Erreur : "Le montant du paiement (2000€) dépasse le montant restant à payer (1340€)"

### Cas 2 : Paiement exact du montant restant
**Tentative :** Enregistrer un paiement de 1 340€ alors qu'il reste 1 340€
**Résultat :** ✅ Paiement accepté, facture passe à "Payé"

### Cas 3 : Paiement après facture payée
**Tentative :** Enregistrer un paiement alors que la facture est déjà "Payé"
**Résultat :** ❌ Le bouton "Enregistrer un paiement" est désactivé

### Cas 4 : Suppression de tous les paiements
**Action :** Supprimer tous les paiements d'une facture
**Résultat :** ✅ La facture repasse à "Non payé", `paid_date` = `NULL`

---

## Structure de données

### Table Facture
```sql
paid_status: 'non_paye' | 'partiellement_paye' | 'paye'
paid_date: DATE | NULL
total_ttc: DECIMAL(12,2)
```

### Table Paiement
```sql
id: INT (PK)
factureId: INT (FK -> Facture.id)
date: DATETIME
moyen: ENUM('cheque', 'virement', 'carte', 'autre')
montant: DECIMAL(12,2)
reference: VARCHAR(100)
created_at: DATETIME
```

### Relation
- Une facture peut avoir plusieurs paiements (`OneToMany`)
- Chaque paiement appartient à une seule facture (`ManyToOne`)

---

## API Endpoints

### Créer un paiement
```http
POST /paiements
Content-Type: application/json

{
  "factureId": 1,
  "date": "2026-01-20T00:00:00Z",
  "moyen": "virement",
  "montant": 1500.00,
  "reference": "VIR-2026-001"
}
```

**Réponse :**
```json
{
  "id": 1,
  "factureId": 1,
  "date": "2026-01-20T00:00:00Z",
  "moyen": "virement",
  "montant": "1500.00",
  "reference": "VIR-2026-001",
  "created_at": "2026-01-20T10:30:00Z"
}
```

### Récupérer les informations de paiement
```http
GET /paiements/info/1
```

**Réponse :**
```json
{
  "factureId": 1,
  "numero_facture": "FAC-2026-00001",
  "total_ttc": 3840.00,
  "total_paye": 1500.00,
  "montant_restant": 2340.00,
  "paid_status": "partiellement_paye",
  "paid_date": null,
  "paiements": [
    {
      "id": 1,
      "date": "2026-01-20T00:00:00Z",
      "moyen": "virement",
      "montant": "1500.00",
      "reference": "VIR-2026-001"
    }
  ]
}
```

### Supprimer un paiement
```http
DELETE /paiements/1
```

**Réponse :**
```json
{
  "message": "Paiement supprimé avec succès"
}
```

---

## Interface utilisateur

### Section "Gestion des paiements"

**Affichage :**
- Statut de paiement avec code couleur
- Total TTC de la facture
- Total payé (vert)
- Montant restant (rouge si > 0, vert si = 0)
- Date de paiement complet (si payé)

**Formulaire d'ajout :**
- Date du paiement (date picker)
- Montant (input numérique avec validation)
- Moyen de paiement (dropdown)
- Référence (input texte)

**Liste des paiements :**
- Affichage chronologique (plus récent en premier)
- Montant, moyen, date, référence
- Bouton de suppression pour chaque paiement

---

## Résumé du scénario

| Étape | Action | Montant payé | Montant restant | Statut |
|-------|--------|--------------|-----------------|--------|
| Initial | Facture publiée | 0,00 € | 3 840,00 € | Non payé |
| 1 | Paiement 1 500€ | 1 500,00 € | 2 340,00 € | Partiellement payé |
| 2 | Paiement 1 000€ | 2 500,00 € | 1 340,00 € | Partiellement payé |
| 3 | Paiement 1 340€ | 3 840,00 € | 0,00 € | Payé |
| 4 | Suppression dernier paiement | 2 500,00 € | 1 340,00 € | Partiellement payé |

---

## Avantages du système

1. **Automatisation** : Mise à jour automatique du statut de paiement
2. **Traçabilité** : Historique complet de tous les paiements
3. **Flexibilité** : Gestion des paiements partiels et multiples
4. **Sécurité** : Validation des montants et empêchement des erreurs
5. **Transparence** : Affichage clair du montant restant à payer
6. **Réversibilité** : Possibilité de supprimer un paiement en cas d'erreur
