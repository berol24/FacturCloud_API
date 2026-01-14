# 🚀 Guide de Déploiement en Production

## 📋 Prérequis

- Docker et Docker Compose installés
- Accès SSH au serveur de production
- Variables d'environnement configurées

## 🔧 Étape 1 : Préparer les variables d'environnement

### Créer le fichier `.env.production`

```bash
# Base de données
DB_HOST=dbms
DB_PORT=3306
DB_USER=myinvoice_user
DB_PASSWORD=VOTRE_MOT_DE_PASSE_SECURISE
DB_DATABASE=my_invoice

# JWT (GÉNÉRER UNE CLÉ SECRÈTE FORTE)
JWT_SECRET=VOTRE_CLE_SECRETE_TRES_LONGUE_ET_ALEATOIRE
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Serveur
PORT=3000
NODE_ENV=production

# Stockage PDF
PDF_STORAGE_DIR=/app/storage/pdfs

# Service Factur-X (URL interne Docker)
FACTURX_SERVICE_URL=http://facturx-service:8000
```

### Générer une clé JWT secrète sécurisée

```bash
# Linux/Mac
openssl rand -base64 32

# Windows PowerShell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

## 🐳 Étape 2 : Construire les images Docker

### Commande complète

```bash
# Se placer à la racine du projet
cd /chemin/vers/GROUPE_10_MyInvoice

# Construire toutes les images
docker-compose -f docker-compose.prod.yml build

# Ou construire une image spécifique
docker-compose -f docker-compose.prod.yml build facturx-service
docker-compose -f docker-compose.prod.yml build backend
```

## 🚀 Étape 3 : Démarrer les services

### Démarrer tous les services

```bash
docker-compose -f docker-compose.prod.yml up -d
```

### Vérifier que les services sont démarrés

```bash
docker-compose -f docker-compose.prod.yml ps
```

Vous devriez voir :
- `facturx-service` : Up (healthy)
- `myinvoice-backend` : Up (healthy)
- `myinvoice-db` : Up (healthy)

## ✅ Étape 4 : Vérifier que tout fonctionne

### Vérifier le service Factur-X

```bash
curl http://localhost:8000/health
```

Réponse attendue :
```json
{
  "status": "ok",
  "facturx_available": true
}
```

### Vérifier le backend NestJS

```bash
curl http://localhost:3000/docs
```

Vous devriez voir la documentation Swagger.

### Vérifier la base de données

```bash
docker exec -it myinvoice-db mysql -u root -p
# Entrer le mot de passe
SHOW DATABASES;
```

## 📊 Étape 5 : Vérifier les logs

### Logs du service Factur-X

```bash
docker-compose -f docker-compose.prod.yml logs -f facturx-service
```

### Logs du backend

```bash
docker-compose -f docker-compose.prod.yml logs -f backend
```

### Logs de la base de données

```bash
docker-compose -f docker-compose.prod.yml logs -f dbms
```

### Tous les logs

```bash
docker-compose -f docker-compose.prod.yml logs -f
```

## 🔄 Commandes de gestion

### Arrêter les services

```bash
docker-compose -f docker-compose.prod.yml stop
```

### Redémarrer les services

```bash
docker-compose -f docker-compose.prod.yml restart
```

### Redémarrer un service spécifique

```bash
docker-compose -f docker-compose.prod.yml restart facturx-service
docker-compose -f docker-compose.prod.yml restart backend
```

### Arrêter et supprimer les conteneurs

```bash
docker-compose -f docker-compose.prod.yml down
```

### Arrêter et supprimer tout (y compris les volumes)

```bash
docker-compose -f docker-compose.prod.yml down -v
```

## 🔍 Dépannage

### Le service Factur-X ne démarre pas

```bash
# Vérifier les logs
docker-compose -f docker-compose.prod.yml logs facturx-service

# Vérifier que l'image est construite
docker images | grep facturx

# Reconstruire l'image
docker-compose -f docker-compose.prod.yml build --no-cache facturx-service
docker-compose -f docker-compose.prod.yml up -d facturx-service
```

### Le backend ne peut pas se connecter au service Factur-X

```bash
# Vérifier que les deux services sont sur le même réseau
docker network inspect groupe_10_myinvoice_api-network

# Tester la connexion depuis le backend
docker exec -it myinvoice-backend wget -O- http://facturx-service:8000/health
```

### Erreur "FACTURX_SERVICE_URL non défini"

```bash
# Vérifier les variables d'environnement du backend
docker exec -it myinvoice-backend env | grep FACTURX

# Si vide, vérifier le docker-compose.prod.yml
# La variable doit être : FACTURX_SERVICE_URL=http://facturx-service:8000
```

### La base de données ne démarre pas

```bash
# Vérifier les logs
docker-compose -f docker-compose.prod.yml logs dbms

# Vérifier les permissions du volume
docker volume inspect groupe_10_myinvoice_db_data

# Supprimer et recréer le volume (ATTENTION : perte de données)
docker-compose -f docker-compose.prod.yml down -v
docker-compose -f docker-compose.prod.yml up -d dbms
```

## 🔐 Sécurité en production

### 1. Changer tous les mots de passe par défaut

- `DB_PASSWORD` : Mot de passe fort pour la base de données
- `JWT_SECRET` : Clé secrète longue et aléatoire

### 2. Ne pas exposer les ports directement

Utilisez un reverse proxy (Nginx, Traefik) :

```nginx
# Exemple Nginx
server {
    listen 80;
    server_name votre-domaine.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /facturx/ {
        proxy_pass http://localhost:8000/;
        proxy_set_header Host $host;
    }
}
```

### 3. Activer HTTPS

Utilisez Let's Encrypt avec Certbot ou votre fournisseur SSL.

### 4. Limiter l'accès aux ports

```bash
# Ne pas exposer le port 8000 publiquement
# Utiliser uniquement le réseau Docker interne
```

## 📈 Monitoring

### Vérifier l'utilisation des ressources

```bash
docker stats
```

### Vérifier l'espace disque

```bash
docker system df
```

### Nettoyer les ressources inutilisées

```bash
docker system prune -a
```

## 🔄 Mise à jour

### Mettre à jour le code

```bash
# 1. Récupérer le nouveau code
git pull origin main

# 2. Reconstruire les images
docker-compose -f docker-compose.prod.yml build

# 3. Redémarrer les services
docker-compose -f docker-compose.prod.yml up -d

# 4. Vérifier les logs
docker-compose -f docker-compose.prod.yml logs -f
```

### Mettre à jour un service spécifique

```bash
# Exemple : mettre à jour le service Factur-X
docker-compose -f docker-compose.prod.yml build facturx-service
docker-compose -f docker-compose.prod.yml up -d facturx-service
```

## 📝 Checklist de déploiement

- [ ] Variables d'environnement configurées (`.env.production`)
- [ ] Clé JWT secrète générée et sécurisée
- [ ] Mot de passe base de données changé
- [ ] Images Docker construites
- [ ] Services démarrés et healthy
- [ ] Service Factur-X répond sur `/health`
- [ ] Backend répond sur `/docs`
- [ ] Base de données accessible
- [ ] Test de génération PDF effectué
- [ ] Logs vérifiés (pas d'erreurs)
- [ ] Reverse proxy configuré (si nécessaire)
- [ ] HTTPS activé (si nécessaire)
- [ ] Monitoring configuré

## 🎯 Commandes rapides (résumé)

```bash
# Déploiement complet
docker-compose -f docker-compose.prod.yml build
docker-compose -f docker-compose.prod.yml up -d
docker-compose -f docker-compose.prod.yml ps
docker-compose -f docker-compose.prod.yml logs -f

# Vérification
curl http://localhost:8000/health
curl http://localhost:3000/docs

# Arrêt
docker-compose -f docker-compose.prod.yml down
```

## 🆘 Support

En cas de problème, vérifiez :
1. Les logs : `docker-compose -f docker-compose.prod.yml logs`
2. L'état des conteneurs : `docker-compose -f docker-compose.prod.yml ps`
3. Les variables d'environnement : `docker exec -it myinvoice-backend env`
4. La connectivité réseau : `docker network inspect groupe_10_myinvoice_api-network`
