# Correction de l'erreur de doublon de numéro de facture

## Problème

Erreur `Duplicate entry 'FAC-2026-00001' for key 'IDX_797a933ba5338b4db59898f619'` lors de la publication d'une facture.

**Cause** : La méthode `generateInvoiceNumber` ne vérifiait que les factures publiées et ne vérifiait pas l'unicité du numéro avant de l'assigner. Cela pouvait causer des doublons si :
- Une facture avec ce numéro existe déjà en brouillon ou finalisée
- Deux factures sont publiées simultanément (race condition)

## Corrections apportées

### 1. Vérification de l'unicité dans `generateInvoiceNumber`

- Vérifie **toutes** les factures (pas seulement les publiées) pour éviter les doublons
- Exclut les numéros temporaires (`TEMP-*`)
- Exclut la facture actuelle de la recherche
- Boucle jusqu'à trouver un numéro unique (max 100 tentatives)

### 2. Gestion des erreurs de doublon lors de la sauvegarde

- Try-catch autour de `save()` pour détecter les erreurs de doublon
- Si doublon détecté, régénère automatiquement un nouveau numéro
- Retry jusqu'à 3 fois pour gérer les conditions de course

### 3. Amélioration de la recherche

- La recherche inclut maintenant tous les états de facture
- Exclusion explicite de la facture actuelle pour éviter les conflits

## Code modifié

### Avant
```typescript
// Ne vérifiait que les factures publiées
.andWhere('facture.etat = :etat', { etat: 'publie' })
```

### Après
```typescript
// Vérifie toutes les factures (sauf temporaires)
.andWhere('facture.numero_facture NOT LIKE :tempPattern', { tempPattern: 'TEMP-%' })
// + Vérification d'unicité avec boucle de retry
```

## Déploiement

```bash
cd "C:\Users\berol\OneDrive\Bureau\GROUPE_10_MyInvoice"

git add src/factures/facture.service.ts
git commit -m "Fix: Correction de la génération de numéro de facture pour éviter les doublons"
git push origin main

# Créer un tag pour déclencher le déploiement
git tag -a v1.0.X -m "Correction doublon numéro facture"
git push origin v1.0.X
```

## Tests à effectuer

- [ ] Publier une facture sur la première entreprise
- [ ] Publier une facture sur la deuxième entreprise (même numéro généré)
- [ ] Vérifier que les numéros sont uniques
- [ ] Tester la publication simultanée de plusieurs factures

## Notes

- Le système génère maintenant automatiquement le numéro suivant si un doublon est détecté
- La limite de 100 tentatives est une sécurité pour éviter les boucles infinies
- Les numéros temporaires (`TEMP-*`) sont exclus de la recherche
