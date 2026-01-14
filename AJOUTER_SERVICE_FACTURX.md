# 🔧 Ajouter le Service Factur-X au docker-compose.yml

## 📋 Problème

Le service `facturx-service` n'existe pas dans votre `docker-compose.yml`. Il faut l'ajouter.

## ✅ Solution : Ajouter le service au docker-compose.yml

### Sur le serveur (via SSH)

```bash
# Aller dans le répertoire
cd /home/myinvoice/app

# Voir le contenu actuel du docker-compose.yml
cat docker-compose.yml

# Éditer le fichier
nano docker-compose.yml
```

### Ajouter ce service dans le fichier docker-compose.yml

Ajoutez cette section dans le fichier `docker-compose.yml` (généralement après vos autres services) :

```yaml
services:
  # ... vos services existants (api, dbms, etc.) ...
  
  # Service Factur-X Python
  facturx-service:
    build:
      context: ./facturx-service
      dockerfile: Dockerfile
    container_name: facturx-service
    restart: unless-stopped
    ports:
      - "8000:8000"
    networks:
      - default  # Utilisez le réseau par défaut ou le nom de votre réseau existant
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
    environment:
      - PYTHONUNBUFFERED=1
```

### Si vous avez un réseau personnalisé

Si votre `docker-compose.yml` utilise un réseau personnalisé (par exemple `api-network`), utilisez ce nom au lieu de `default` :

```yaml
networks:
  - api-network  # ou le nom de votre réseau
```

### Vérifier le réseau existant

```bash
# Voir les réseaux définis dans docker-compose.yml
grep -A 5 "networks:" docker-compose.yml

# Ou voir tous les services
grep "container_name:" docker-compose.yml
```

## 🚀 Après avoir ajouté le service

### 1. Sauvegarder le fichier

Dans `nano` :
- Appuyez sur `Ctrl+O` pour sauvegarder
- Appuyez sur `Enter` pour confirmer
- Appuyez sur `Ctrl+X` pour quitter

### 2. Construire le service

```bash
docker compose build facturx-service
```

### 3. Démarrer le service

```bash
docker compose up -d facturx-service
```

### 4. Vérifier

```bash
# Voir l'état
docker compose ps

# Tester le healthcheck
curl http://localhost:8000/health

# Voir les logs
docker compose logs facturx-service
```

## 📝 Exemple Complet

Si votre `docker-compose.yml` ressemble à ça :

```yaml
services:
  api:
    # ... configuration existante ...
    networks:
      - default
  
  dbms:
    # ... configuration existante ...
    networks:
      - default

networks:
  default:
    driver: bridge
```

Ajoutez simplement :

```yaml
services:
  api:
    # ... configuration existante ...
  
  dbms:
    # ... configuration existante ...
  
  facturx-service:
    build:
      context: ./facturx-service
      dockerfile: Dockerfile
    container_name: facturx-service
    restart: unless-stopped
    ports:
      - "8000:8000"
    networks:
      - default
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
    environment:
      - PYTHONUNBUFFERED=1

networks:
  default:
    driver: bridge
```

## 🔍 Vérification Rapide

```bash
# Vérifier que le service est bien défini
docker compose config | grep -A 10 facturx-service

# Si vous voyez la configuration, c'est bon !
```
