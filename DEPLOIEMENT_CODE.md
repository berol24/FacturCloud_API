# 🚀 Déployer les Modifications sur le Serveur

## 📋 Situation Actuelle

- ✅ Service Factur-X configuré et fonctionnel sur le serveur
- ✅ Variable `FACTURX_SERVICE_URL` configurée
- ❌ Code modifié (chargement dotenv, corrections XML) pas encore sur le serveur

## 🔄 Processus de Déploiement

### Étape 1 : Vérifier les modifications locales

**Sur votre PC :**

```bash
cd C:\Users\berol\OneDrive\Bureau\GROUPE_10_MyInvoice

# Voir les fichiers modifiés
git status

# Vous devriez voir :
# - src/main.ts (ajout de dotenv.config())
# - src/factures/facture.controller.ts (corrections XML Factur-X)
# - facturx-service/ (nouveau dossier)
```

### Étape 2 : Commiter et pousser sur GitLab

```bash
# Ajouter tous les fichiers modifiés
git add .

# Commiter avec un message descriptif
git commit -m "Ajout service Factur-X et corrections conformité PDF/A-3"

# Pousser sur GitLab
git push origin main
```

### Étape 3 : Sur le serveur, récupérer les modifications

**Sur le serveur (via SSH) :**

```bash
cd /home/myinvoice/app

# Si vous utilisez Git pour déployer
git pull origin main

# OU si le code est dans un autre répertoire
# Trouvez où est le code source
ls -la
# Cherchez un dossier avec le code source (peut-être dans un volume monté)
```

### Étape 4 : Reconstruire l'image Docker du backend

**Option A : Si vous avez accès au code source sur le serveur**

```bash
# Reconstruire l'image avec le nouveau code
docker compose build api

# Redémarrer le service
docker compose up -d api
```

**Option B : Si l'image vient d'un registry (votre cas)**

Votre `docker-compose.yml` utilise :
```yaml
image: registry.mt.glassworks.tech/bertino/groupe_10_myinvoice/api-prod:latest
```

Donc vous devez :

1. **Sur votre PC ou via CI/CD** : Reconstruire l'image et la pousser sur le registry
2. **Sur le serveur** : Récupérer la nouvelle image

```bash
# Récupérer la nouvelle image depuis le registry
docker compose pull api

# Redémarrer avec la nouvelle image
docker compose up -d api
```

## 🔍 Comment savoir comment votre déploiement fonctionne ?

### Vérifier si vous avez un pipeline CI/CD

```bash
# Sur le serveur
ls -la /home/myinvoice/app

# Cherchez des fichiers comme :
# - .gitlab-ci.yml
# - .github/workflows/
# - deploy.sh
# - docker-compose.yml (pour voir comment l'image est construite)
```

### Vérifier où est le code source

```bash
# Voir les volumes montés dans le conteneur api
docker compose exec api ls -la

# Ou voir la configuration du conteneur
docker inspect app-api-1 | grep -A 10 Mounts
```

## 🎯 Solution Rapide : Déploiement Manuel

Si vous n'avez pas de CI/CD configuré, voici comment déployer manuellement :

### 1. Sur votre PC : Pousser le code

```bash
git add .
git commit -m "Ajout service Factur-X"
git push origin main
```

### 2. Sur le serveur : Récupérer et construire

```bash
cd /home/myinvoice/app

# Si le code est dans un dossier séparé
cd /chemin/vers/code-source
git pull origin main

# Construire l'image
docker build -t registry.mt.glassworks.tech/bertino/groupe_10_myinvoice/api-prod:latest .

# Pousser l'image sur le registry (si vous avez les droits)
docker push registry.mt.glassworks.tech/bertino/groupe_10_myinvoice/api-prod:latest

# OU construire directement pour docker-compose
cd /home/myinvoice/app
docker compose build api
docker compose up -d api
```

## ⚠️ Important

Votre `docker-compose.yml` utilise une image pré-construite depuis un registry. Pour que vos modifications soient prises en compte, vous devez :

1. **Soit** reconstruire l'image avec le nouveau code et la pousser sur le registry
2. **Soit** modifier le `docker-compose.yml` pour construire l'image localement :

```yaml
  api:
    build:
      context: ./  # Chemin vers le code source
      dockerfile: config/docker/Dockerfile.prod
    # image: registry.mt.glassworks.tech/...  # Commentez cette ligne
    ports:
      - "127.0.0.1:5151:5050"
    # ... reste de la config
```

## 🎯 Prochaines Étapes

1. **Pousser le code sur GitLab** depuis votre PC
2. **Vérifier comment votre déploiement fonctionne** (CI/CD ou manuel)
3. **Reconstruire/déployer** le backend avec le nouveau code
4. **Tester** la génération de PDF

Dites-moi comment vous déployez habituellement votre backend (CI/CD, manuel, etc.) et je vous guiderai plus précisément !
