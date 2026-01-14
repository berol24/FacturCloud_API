# 🚀 Méthode Optimisée pour Transférer le Service Factur-X

## ⚠️ Problème Actuel

Le transfert avec `scp` inclut tous les fichiers Python installés localement (dépendances, cache, etc.), ce qui est très long et inutile.

## ✅ Solution Recommandée : Construire directement sur le serveur

### Option 1 : Utiliser Git (Recommandé)

**Sur votre ordinateur local :**
```bash
# Vérifier que tout est commité
git status

# Pousser les changements
git add facturx-service/
git commit -m "Ajout service Factur-X"
git push origin main
```

**Sur le serveur (via SSH) :**
```bash
# Se connecter
ssh myinvoice@groupe10.glassworks-playground.fr

# Aller dans le répertoire
cd ~/app

# Récupérer les changements
git pull origin main

# Construire directement sur le serveur
docker compose build facturx-service
docker compose up -d facturx-service
```

### Option 2 : Transférer uniquement les fichiers nécessaires

**Sur votre ordinateur local :**
```bash
# Créer une archive propre (sans __pycache__, venv, etc.)
cd C:\Users\berol\OneDrive\Bureau\GROUPE_10_MyInvoice

# Créer un dossier temporaire propre
mkdir facturx-service-clean
copy facturx-service\main.py facturx-service-clean\
copy facturx-service\requirements.txt facturx-service-clean\
copy facturx-service\Dockerfile facturx-service-clean\

# Créer une archive
tar -czf facturx-service.tar.gz facturx-service-clean

# Transférer l'archive
scp facturx-service.tar.gz myinvoice@groupe10.glassworks-playground.fr:~/app/

# Nettoyer
rmdir /s facturx-service-clean
del facturx-service.tar.gz
```

**Sur le serveur (via SSH) :**
```bash
# Se connecter
ssh myinvoice@groupe10.glassworks-playground.fr

# Aller dans le répertoire
cd ~/app

# Extraire l'archive
tar -xzf facturx-service.tar.gz
mv facturx-service-clean facturx-service

# Construire
docker compose build facturx-service
docker compose up -d facturx-service

# Nettoyer
rm facturx-service.tar.gz
```

### Option 3 : Laisser le transfert continuer (si déjà en cours)

Si le transfert est déjà en cours et avance bien, vous pouvez le laisser finir. Une fois terminé :

**Sur le serveur :**
```bash
# Nettoyer les fichiers inutiles
cd ~/app/facturx-service
rm -rf __pycache__
rm -rf *.pyc
# Les autres dépendances seront réinstallées par Docker de toute façon

# Construire avec Docker (qui réinstallera proprement)
docker compose build facturx-service
docker compose up -d facturx-service
```

## 🎯 Méthode la Plus Simple (Recommandée)

**1. Sur votre PC : Vérifier que les fichiers essentiels sont présents**
```bash
cd C:\Users\berol\OneDrive\Bureau\GROUPE_10_MyInvoice\facturx-service
dir
# Vous devriez voir : main.py, requirements.txt, Dockerfile
```

**2. Sur le serveur : Créer le dossier et copier manuellement les 3 fichiers**

**Sur votre PC (PowerShell) :**
```powershell
# Transférer uniquement les fichiers essentiels
scp facturx-service\main.py myinvoice@groupe10.glassworks-playground.fr:~/app/facturx-service/
scp facturx-service\requirements.txt myinvoice@groupe10.glassworks-playground.fr:~/app/facturx-service/
scp facturx-service\Dockerfile myinvoice@groupe10.glassworks-playground.fr:~/app/facturx-service/
```

**Sur le serveur (via SSH) :**
```bash
# Créer le dossier si nécessaire
mkdir -p ~/app/facturx-service

# Vérifier que les fichiers sont là
ls -la ~/app/facturx-service/

# Construire
cd ~/app
docker compose build facturx-service
docker compose up -d facturx-service
```

## ✅ Après le Transfert

Une fois les fichiers transférés (quelle que soit la méthode), sur le serveur :

```bash
# Aller dans le répertoire
cd ~/app

# Vérifier que le docker-compose.yml contient le service facturx-service
# Si non, l'ajouter (voir DEPLOIEMENT_FACTURX_PRODUCTION.md)

# Construire l'image Docker
docker compose build facturx-service

# Démarrer le service
docker compose up -d facturx-service

# Vérifier
curl http://localhost:8000/health
```

## 💡 Note Importante

**Docker va réinstaller toutes les dépendances Python de toute façon** lors de la construction de l'image. Donc peu importe si vous transférez les fichiers Python locaux ou non - Docker les réinstallera proprement dans le conteneur.

Le transfert actuel fonctionnera, mais il est plus lent que nécessaire. Vous pouvez :
- **Laisser finir** le transfert en cours (ça fonctionnera)
- **Annuler** (Ctrl+C) et utiliser une des méthodes optimisées ci-dessus
