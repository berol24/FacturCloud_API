# Guide de déploiement manuel du backend

## Prérequis
- Accès SSH au VPS : `ssh myinvoice@groupe10.glassworks-playground.fr`
- Docker et Docker Compose installés sur le VPS

## Étapes de déploiement

### 1. Se connecter au VPS
```bash
ssh myinvoice@groupe10.glassworks-playground.fr
```

### 2. Aller dans le dossier de l'application
```bash
cd ~/app
```

### 3. Mettre à jour le code (si vous avez un dépôt Git sur le VPS)
```bash
git pull origin main
```

### 4. Reconstruire et redémarrer le conteneur
```bash
docker compose pull api
docker compose up --force-recreate api -d
```

### 5. Vérifier les logs
```bash
docker compose logs -f api
```

### 6. Si vous avez des migrations de base de données
```bash
docker compose exec api npm run migrate:prod
```

## Commandes utiles

### Voir les conteneurs en cours d'exécution
```bash
docker compose ps
```

### Redémarrer le backend
```bash
docker compose restart api
```

### Voir les logs en temps réel
```bash
docker compose logs -f api
```

### Arrêter le backend
```bash
docker compose stop api
```

### Démarrer le backend
```bash
docker compose start api
```
