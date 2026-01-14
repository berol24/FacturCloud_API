# 🔧 Correction du Dockerfile - Package icc-profiles

## ❌ Problème

Le package `icc-profiles` n'est plus disponible dans les versions récentes de Debian. Il a été remplacé par `icc-profiles-free`.

## ✅ Solution

Sur le serveur, modifiez le Dockerfile :

```bash
cd /home/myinvoice/app/facturx-service
nano Dockerfile
```

**Changez cette ligne :**
```dockerfile
icc-profiles \
```

**Par :**
```dockerfile
icc-profiles-free \
```

## 📝 Correction Complète

La section devrait ressembler à ça :

```dockerfile
RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    build-essential \
    libxml2-dev \
    libxslt1-dev \
    zlib1g-dev \
    libjpeg62-turbo-dev \
    libfreetype6-dev \
    fonts-dejavu \
    fonts-liberation \
    icc-profiles-free \
    curl \
  && rm -rf /var/lib/apt/lists/*
```

## 🚀 Après la Correction

```bash
# Sauvegarder dans nano : Ctrl+O, Enter, Ctrl+X

# Reconstruire
docker compose build facturx-service

# Démarrer
docker compose up -d facturx-service

# Vérifier
curl http://localhost:8000/health
```
