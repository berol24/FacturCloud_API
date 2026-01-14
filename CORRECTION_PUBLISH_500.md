# Correction de l'erreur 500 lors de la publication

## Problème résolu

L'erreur 500 lors de la publication d'une facture était causée par :
1. **Absence de vérification du client** : La méthode `publish` utilisait `facture.client.id` sans vérifier si `facture.client` existe
2. **Gestion d'erreur insuffisante** : Les erreurs dans `logEvent` ou `createFacturXMeta` bloquaient toute la publication
3. **Données manquantes** : `createFacturXMeta` ne gérait pas les cas où certaines données sont manquantes

## Corrections apportées

### 1. Vérification du client avant publication
```typescript
if (!facture.client) {
  throw new BadRequestException(`Facture cannot be published: client is missing`);
}
```

### 2. Gestion d'erreur améliorée
- Les erreurs dans `logEvent` et `createFacturXMeta` ne bloquent plus la publication
- Les erreurs sont loggées mais n'empêchent pas la facture d'être publiée

### 3. Amélioration de `createFacturXMeta`
- Vérification que le client existe
- Gestion des valeurs par défaut pour les champs manquants
- Gestion des valeurs null pour le SIRET

## Déploiement

### Option 1 : Via GitLab CI/CD (recommandé)

```bash
cd "C:\Users\berol\OneDrive\Bureau\GROUPE_10_MyInvoice"

# Commiter les changements
git add src/factures/facture.service.ts
git commit -m "Fix: Amélioration de la gestion d'erreur lors de la publication des factures"
git push origin main

# Créer un tag pour déclencher le déploiement
git tag -a v1.0.X -m "Correction erreur 500 publication"
git push origin v1.0.X
```

Puis dans GitLab :
1. Aller dans CI/CD > Pipelines
2. Attendre que le build soit terminé
3. Déclencher manuellement le job `deploy-job`

### Option 2 : Déploiement manuel

```bash
# Se connecter au VPS
ssh myinvoice@groupe10.glassworks-playground.fr

# Aller dans le dossier de l'app
cd ~/app

# Mettre à jour le code (si Git est configuré)
git pull origin main

# Reconstruire et redémarrer
docker compose pull api
docker compose up --force-recreate api -d

# Vérifier les logs
docker compose logs -f api
```

## Vérification après déploiement

1. **Tester la publication** sur la deuxième entreprise
2. **Vérifier les logs** pour s'assurer qu'il n'y a plus d'erreurs :
   ```bash
   docker compose logs api --tail=50 | grep -i "publish\|error\|erreur"
   ```

## Diagnostic si le problème persiste

Si l'erreur persiste après le déploiement, vérifiez :

1. **Les logs du backend** :
   ```bash
   docker compose logs api --tail=100
   ```

2. **Que la facture a bien un client** :
   - Vérifier dans la base de données que `facture.clientId` n'est pas null
   - Vérifier que le client existe dans la table `Client`

3. **Les données du client** :
   - Vérifier que le client a au moins `nom` ou `raison_sociale`

## Tests à effectuer

- [ ] Publier une facture sur la première entreprise (devrait fonctionner)
- [ ] Publier une facture sur la deuxième entreprise (devrait maintenant fonctionner)
- [ ] Vérifier que les métadonnées Factur-X sont créées
- [ ] Vérifier que l'événement est enregistré dans EventLog
