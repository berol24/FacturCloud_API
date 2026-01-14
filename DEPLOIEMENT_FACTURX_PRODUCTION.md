# 🚀 Déploiement du Service Factur-X sur votre Serveur de Production

## 📍 Votre Configuration Actuelle

- **Backend en production** : https://groupe10.glassworks-playground.fr/
- **Serveur SSH** : `ssh myinvoice@groupe10.glassworks-playground.fr`
- **Répertoire de l'application** : `~/app`

## 🎯 Objectif

Ajouter le service Factur-X Python sur le même serveur et le connecter à votre backend existant.

---

## 📋 Étape 1 : Se connecter au serveur

**Où exécuter cette commande :** Sur votre ordinateur local (terminal PowerShell ou CMD)

```bash
ssh myinvoice@groupe10.glassworks-playground.fr
```

Une fois connecté, vous êtes **sur le serveur de production**.

---

## 📋 Étape 2 : Vérifier la structure actuelle

**Où exécuter :** Sur le serveur (après connexion SSH)

```bash
# Aller dans le répertoire de l'application
cd ~/app

# Voir la structure actuelle
ls -la

# Vérifier si Docker Compose est installé
docker compose version

# Voir les conteneurs en cours d'exécution
docker compose ps
```

---

## 📋 Étape 3 : Transférer les fichiers du service Factur-X

**Où exécuter :** Sur votre ordinateur local (nouveau terminal, gardez SSH ouvert)

### Option A : Si vous avez Git sur le serveur

```bash
# Sur le serveur (via SSH)
cd ~/app
git pull origin main
```

### Option B : Transférer les fichiers manuellement

**Sur votre ordinateur local**, dans un nouveau terminal :

```bash
# Depuis votre ordinateur local
cd C:\Users\berol\OneDrive\Bureau\GROUPE_10_MyInvoice

# Transférer le dossier facturx-service
scp -r facturx-service myinvoice@groupe10.glassworks-playground.fr:~/app/

# Transférer le docker-compose.prod.yml
scp docker-compose.prod.yml myinvoice@groupe10.glassworks-playground.fr:~/app/
```

---

## 📋 Étape 4 : Vérifier/Créer le docker-compose.yml sur le serveur

**Où exécuter :** Sur le serveur (via SSH)

```bash
# Aller dans le répertoire
cd ~/app

# Voir si un docker-compose.yml existe déjà
cat docker-compose.yml

# Si oui, on va l'adapter
# Si non, on va créer un nouveau fichier
```

### Si vous avez déjà un docker-compose.yml

Ajoutez le service Factur-X à votre fichier existant. Ouvrez le fichier :

```bash
nano docker-compose.yml
```

Ajoutez ce service :

```yaml
services:
  # ... vos services existants ...
  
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
      - votre-reseau-existant  # Utilisez le même réseau que votre backend
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
    environment:
      - PYTHONUNBUFFERED=1
```

### Si vous n'avez pas de docker-compose.yml

Créez un nouveau fichier :

```bash
nano docker-compose.yml
```

Copiez le contenu de `docker-compose.prod.yml` et adaptez-le.

---

## 📋 Étape 5 : Construire et démarrer le service Factur-X

**Où exécuter :** Sur le serveur (via SSH)

```bash
# Aller dans le répertoire
cd ~/app

# Construire l'image du service Factur-X
docker compose build facturx-service

# Démarrer le service Factur-X
docker compose up -d facturx-service

# Vérifier qu'il est démarré
docker compose ps

# Vérifier les logs
docker compose logs facturx-service
```

---

## 📋 Étape 6 : Vérifier que le service Factur-X fonctionne

**Où exécuter :** Sur le serveur (via SSH)

```bash
# Tester le healthcheck
curl http://localhost:8000/health

# Vous devriez voir :
# {"status":"ok","facturx_available":true}
```

Si ça ne fonctionne pas, vérifiez les logs :

```bash
docker compose logs facturx-service
```

---

## 📋 Étape 7 : Configurer le backend pour utiliser Factur-X

**Où exécuter :** Sur le serveur (via SSH)

### Option A : Si vous utilisez des variables d'environnement dans Docker

```bash
# Vérifier le docker-compose.yml de votre backend
cat docker-compose.yml | grep -A 20 "api:"

# Ajouter la variable FACTURX_SERVICE_URL dans la section environment
# FACTURX_SERVICE_URL=http://facturx-service:8000
```

### Option B : Si vous utilisez un fichier .env

```bash
# Vérifier si un fichier .env existe
ls -la .env

# Ajouter la variable
echo "FACTURX_SERVICE_URL=http://facturx-service:8000" >> .env

# Ou éditer le fichier
nano .env
```

Ajoutez cette ligne :
```
FACTURX_SERVICE_URL=http://facturx-service:8000
```

### Redémarrer le backend pour prendre en compte la nouvelle variable

```bash
# Redémarrer le backend
docker compose restart api

# Ou si votre service s'appelle différemment
docker compose restart votre-service-backend

# Vérifier les logs
docker compose logs -f api
```

---

## 📋 Étape 8 : Tester l'intégration complète

**Où exécuter :** Sur le serveur (via SSH) ou depuis votre navigateur

### Test 1 : Vérifier que le backend peut accéder au service Factur-X

```bash
# Depuis l'intérieur du conteneur backend
docker compose exec api wget -O- http://facturx-service:8000/health

# Vous devriez voir la réponse JSON
```

### Test 2 : Tester depuis votre application

1. **Connectez-vous** à votre application : https://groupe10.glassworks-playground.fr/
2. **Créez et publiez** une facture
3. **Téléchargez le PDF**
4. **Vérifiez les logs** du backend :

```bash
docker compose logs -f api | grep FacturX
```

Vous devriez voir :
```
[FacturX] ✅ PDF Factur-X généré via microservice
```

---

## 🔧 Commandes Utiles pour la Gestion

**Où exécuter :** Sur le serveur (via SSH)

### Voir l'état de tous les services

```bash
docker compose ps
```

### Voir les logs du service Factur-X

```bash
docker compose logs -f facturx-service
```

### Redémarrer le service Factur-X

```bash
docker compose restart facturx-service
```

### Reconstruire le service Factur-X (après une mise à jour)

```bash
docker compose build --no-cache facturx-service
docker compose up -d facturx-service
```

### Vérifier l'utilisation des ressources

```bash
docker stats facturx-service
```

---

## 🐛 Dépannage

### Le service Factur-X ne démarre pas

```bash
# Vérifier les logs
docker compose logs facturx-service

# Vérifier que le Dockerfile existe
ls -la facturx-service/Dockerfile

# Reconstruire sans cache
docker compose build --no-cache facturx-service
```

### Le backend ne peut pas se connecter au service Factur-X

```bash
# Vérifier que les deux services sont sur le même réseau
docker network ls
docker network inspect votre-reseau

# Tester la connexion depuis le backend
docker compose exec api ping facturx-service
docker compose exec api wget -O- http://facturx-service:8000/health
```

### Erreur "FACTURX_SERVICE_URL non défini"

```bash
# Vérifier les variables d'environnement du backend
docker compose exec api env | grep FACTURX

# Si vide, ajouter la variable dans docker-compose.yml ou .env
# Puis redémarrer le backend
docker compose restart api
```

---

## ✅ Checklist de Déploiement

- [ ] Connecté au serveur via SSH
- [ ] Fichiers du service Factur-X transférés sur le serveur
- [ ] Service Factur-X ajouté au docker-compose.yml
- [ ] Image Docker construite (`docker compose build facturx-service`)
- [ ] Service démarré (`docker compose up -d facturx-service`)
- [ ] Healthcheck fonctionne (`curl http://localhost:8000/health`)
- [ ] Variable `FACTURX_SERVICE_URL` configurée dans le backend
- [ ] Backend redémarré pour prendre en compte la variable
- [ ] Test de génération PDF effectué
- [ ] Logs vérifiés (pas d'erreurs)

---

## 📝 Résumé des Commandes Essentielles

**Sur votre ordinateur local :**
```bash
# Se connecter au serveur
ssh myinvoice@groupe10.glassworks-playground.fr

# Transférer les fichiers (dans un autre terminal)
scp -r facturx-service myinvoice@groupe10.glassworks-playground.fr:~/app/
```

**Sur le serveur (après connexion SSH) :**
```bash
# Aller dans le répertoire
cd ~/app

# Construire le service Factur-X
docker compose build facturx-service

# Démarrer le service
docker compose up -d facturx-service

# Vérifier
curl http://localhost:8000/health

# Configurer le backend (ajouter FACTURX_SERVICE_URL dans docker-compose.yml ou .env)
# Puis redémarrer
docker compose restart api

# Vérifier les logs
docker compose logs -f api | grep FacturX
```

---

## 🎯 Résultat Attendu

Après ces étapes :

1. ✅ Le service Factur-X tourne sur le port 8000
2. ✅ Votre backend peut y accéder via `http://facturx-service:8000`
3. ✅ Les factures générées sont conformes Factur-X
4. ✅ Les logs montrent `[FacturX] ✅ PDF Factur-X généré via microservice`

---

**Besoin d'aide ?** Vérifiez les logs avec `docker compose logs -f` pour voir les erreurs éventuelles.
