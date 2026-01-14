# Debug de l'erreur 500 lors de la publication

## Problème
Erreur 500 lors de la publication d'une facture sur la deuxième entreprise, mais fonctionne sur la première.

## Causes possibles

1. **Facture sans client ou compte** : La facture pourrait ne pas avoir de `client` ou `compte` chargé
2. **Données manquantes** : Le client ou le compte pourrait manquer des champs requis (raison_sociale, nom, siret)
3. **Erreur dans createFacturXMeta** : Problème lors de la création des métadonnées Factur-X
4. **Erreur dans logEvent** : Problème lors de l'enregistrement de l'événement

## Vérification des logs

Sur le VPS, vérifiez les logs du backend :

```bash
ssh myinvoice@groupe10.glassworks-playground.fr
cd ~/app
docker compose logs api --tail=100
```

Cherchez les erreurs autour de la publication de la facture #31.

## Solution temporaire

Ajoutez un try-catch dans la méthode `publish` pour capturer l'erreur exacte.
