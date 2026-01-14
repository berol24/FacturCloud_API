# 🚀 Commandes de Déploiement en Production

## ⚡ Commandes Rapides (Copier-Coller)

### 1️⃣ Préparer l'environnement

```bash
# Se placer dans le répertoire du projet
cd /chemin/vers/GROUPE_10_MyInvoice

# Créer le fichier .env.production (modifier les valeurs)
cat > .env.production << EOF
DB_HOST=dbms
DB_PORT=3306
DB_USER=myinvoice_user
DB_PASSWORD=VOTRE_MOT_DE_PASSE_SECURISE
DB_DATABASE=my_invoice
JWT_SECRET=VOTRE_CLE_SECRETE_TRES_LONGUE
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
PORT=3000
NODE_ENV=production
PDF_STORAGE_DIR=/app/storage/pdfs
FACTURX_SERVICE_URL=http://facturx-service:8000
EOF
```

### 2️⃣ Construire les images Docker

```bash
docker-compose -f docker-compose.prod.yml build
```

### 3️⃣ Démarrer tous les services

```bash
docker-compose -f docker-compose.prod.yml up -d
```

### 4️⃣ Vérifier que tout fonctionne

```bash
# Vérifier l'état des services
docker-compose -f docker-compose.prod.yml ps

# Vérifier le service Factur-X
curl http://localhost:8000/health

# Vérifier le backend
curl http://localhost:3000/docs
```

### 5️⃣ Voir les logs

```bash
# Tous les logs
docker-compose -f docker-compose.prod.yml logs -f

# Logs du service Factur-X uniquement
docker-compose -f docker-compose.prod.yml logs -f facturx-service

# Logs du backend uniquement
docker-compose -f docker-compose.prod.yml logs -f backend
```

---

## 📋 Commandes Détaillées par Étape

### Étape 1 : Générer une clé JWT secrète

**Linux/Mac :**
```bash
openssl rand -base64 32
```

**Windows PowerShell :**
```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

### Étape 2 : Construire les images

```bash
# Construire toutes les images
docker-compose -f docker-compose.prod.yml build

# Construire sans cache (si problème)
docker-compose -f docker-compose.prod.yml build --no-cache

# Construire une image spécifique
docker-compose -f docker-compose.prod.yml build facturx-service
docker-compose -f docker-compose.prod.yml build backend
```

### Étape 3 : Démarrer les services

```bash
# Démarrer en arrière-plan
docker-compose -f docker-compose.prod.yml up -d

# Démarrer et voir les logs
docker-compose -f docker-compose.prod.yml up

# Démarrer un service spécifique
docker-compose -f docker-compose.prod.yml up -d facturx-service
docker-compose -f docker-compose.prod.yml up -d backend
docker-compose -f docker-compose.prod.yml up -d dbms
```

### Étape 4 : Vérifications

```bash
# État des conteneurs
docker-compose -f docker-compose.prod.yml ps

# Healthcheck du service Factur-X
curl http://localhost:8000/health

# Healthcheck du backend
curl http://localhost:3000/docs

# Tester depuis l'intérieur d'un conteneur
docker exec -it myinvoice-backend wget -O- http://facturx-service:8000/health
```

### Étape 5 : Gestion des services

```bash
# Arrêter les services
docker-compose -f docker-compose.prod.yml stop

# Redémarrer les services
docker-compose -f docker-compose.prod.yml restart

# Redémarrer un service spécifique
docker-compose -f docker-compose.prod.yml restart facturx-service

# Arrêter et supprimer les conteneurs
docker-compose -f docker-compose.prod.yml down

# Arrêter et supprimer tout (y compris volumes)
docker-compose -f docker-compose.prod.yml down -v
```

---

## 🔍 Commandes de Dépannage

### Vérifier les logs d'erreur

```bash
# Logs du service Factur-X
docker-compose -f docker-compose.prod.yml logs facturx-service

# Logs du backend
docker-compose -f docker-compose.prod.yml logs backend

# Logs des 50 dernières lignes
docker-compose -f docker-compose.prod.yml logs --tail=50 facturx-service

# Logs en temps réel
docker-compose -f docker-compose.prod.yml logs -f facturx-service
```

### Vérifier les variables d'environnement

```bash
# Variables du backend
docker exec -it myinvoice-backend env | grep FACTURX

# Variables du service Factur-X
docker exec -it facturx-service env
```

### Vérifier la connectivité réseau

```bash
# Inspecter le réseau Docker
docker network inspect groupe_10_myinvoice_api-network

# Tester la connexion depuis le backend vers Factur-X
docker exec -it myinvoice-backend ping facturx-service
docker exec -it myinvoice-backend wget -O- http://facturx-service:8000/health
```

### Reconstruire un service

```bash
# Reconstruire le service Factur-X
docker-compose -f docker-compose.prod.yml build --no-cache facturx-service
docker-compose -f docker-compose.prod.yml up -d facturx-service

# Reconstruire le backend
docker-compose -f docker-compose.prod.yml build --no-cache backend
docker-compose -f docker-compose.prod.yml up -d backend
```

### Accéder aux conteneurs

```bash
# Accéder au conteneur Factur-X
docker exec -it facturx-service bash

# Accéder au conteneur backend
docker exec -it myinvoice-backend sh

# Accéder à la base de données
docker exec -it myinvoice-db mysql -u root -p
```

---

## 🔄 Commandes de Mise à Jour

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
docker-compose -f docker-compose.prod.yml logs -f facturx-service
```

---

## 📊 Commandes de Monitoring

### Vérifier l'utilisation des ressources

```bash
# Statistiques en temps réel
docker stats

# Statistiques d'un conteneur spécifique
docker stats facturx-service
docker stats myinvoice-backend
```

### Vérifier l'espace disque

```bash
# Espace utilisé par Docker
docker system df

# Détails des volumes
docker volume ls
docker volume inspect groupe_10_myinvoice_db_data
```

### Nettoyer les ressources

```bash
# Nettoyer les images non utilisées
docker image prune -a

# Nettoyer les conteneurs arrêtés
docker container prune

# Nettoyer tout (ATTENTION)
docker system prune -a
```

---

## 🎯 Script de Déploiement Complet

Créez un fichier `deploy.sh` :

```bash
#!/bin/bash

set -e

echo "🚀 Déploiement en production..."

# Vérifier que Docker est installé
if ! command -v docker &> /dev/null; then
    echo "❌ Docker n'est pas installé"
    exit 1
fi

# Vérifier que Docker Compose est installé
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose n'est pas installé"
    exit 1
fi

# Vérifier que le fichier .env.production existe
if [ ! -f .env.production ]; then
    echo "⚠️  Le fichier .env.production n'existe pas"
    echo "Création d'un fichier .env.production à partir de .env.example..."
    cp .env.example .env.production
    echo "⚠️  Veuillez modifier .env.production avec vos valeurs de production"
    exit 1
fi

# Construire les images
echo "📦 Construction des images Docker..."
docker-compose -f docker-compose.prod.yml build

# Démarrer les services
echo "🚀 Démarrage des services..."
docker-compose -f docker-compose.prod.yml up -d

# Attendre que les services soient prêts
echo "⏳ Attente du démarrage des services..."
sleep 10

# Vérifier le service Factur-X
echo "🔍 Vérification du service Factur-X..."
if curl -f http://localhost:8000/health > /dev/null 2>&1; then
    echo "✅ Service Factur-X opérationnel"
else
    echo "❌ Le service Factur-X ne répond pas"
    docker-compose -f docker-compose.prod.yml logs facturx-service
    exit 1
fi

# Vérifier le backend
echo "🔍 Vérification du backend..."
if curl -f http://localhost:3000/docs > /dev/null 2>&1; then
    echo "✅ Backend opérationnel"
else
    echo "❌ Le backend ne répond pas"
    docker-compose -f docker-compose.prod.yml logs backend
    exit 1
fi

echo "✅ Déploiement terminé avec succès !"
echo ""
echo "📊 État des services :"
docker-compose -f docker-compose.prod.yml ps
```

Rendre le script exécutable :
```bash
chmod +x deploy.sh
```

Exécuter :
```bash
./deploy.sh
```

---

## ✅ Checklist Rapide

```bash
# 1. Préparer l'environnement
# Créer .env.production avec les bonnes valeurs

# 2. Construire
docker-compose -f docker-compose.prod.yml build

# 3. Démarrer
docker-compose -f docker-compose.prod.yml up -d

# 4. Vérifier
docker-compose -f docker-compose.prod.yml ps
curl http://localhost:8000/health
curl http://localhost:3000/docs

# 5. Logs
docker-compose -f docker-compose.prod.yml logs -f
```

---

## 🆘 En cas de problème

1. **Vérifier les logs** : `docker-compose -f docker-compose.prod.yml logs`
2. **Vérifier l'état** : `docker-compose -f docker-compose.prod.yml ps`
3. **Vérifier les variables** : `docker exec -it myinvoice-backend env | grep FACTURX`
4. **Reconstruire** : `docker-compose -f docker-compose.prod.yml build --no-cache`
