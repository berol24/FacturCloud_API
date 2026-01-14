# 🔧 Configurer le Backend pour Utiliser le Service Factur-X

## ✅ Étape 1 : Vérifier que le service Factur-X fonctionne

Vous avez déjà fait ça :
```bash
curl http://localhost:8000/health
# Résultat : {"status":"ok","facturx_available":true}
```

## 🔧 Étape 2 : Configurer la variable d'environnement dans le backend

Le backend doit connaître l'URL du service Factur-X. Il y a deux façons :

### Option A : Via le fichier .env (Recommandé)

```bash
cd /home/myinvoice/app

# Vérifier si le fichier .env existe
ls -la .env

# Éditer le fichier .env
nano .env
```

**Ajoutez cette ligne dans le fichier .env :**
```
FACTURX_SERVICE_URL=http://facturx-service:8000
```

**Important :** Utilisez `http://facturx-service:8000` (nom du conteneur Docker) et non `http://localhost:8000` car le backend communique avec le service via le réseau Docker interne.

### Option B : Via docker-compose.yml

Si vous préférez, ajoutez la variable directement dans le service `api` du `docker-compose.yml` :

```bash
nano docker-compose.yml
```

Dans la section `api`, ajoutez dans `environment:` :
```yaml
  api:
    # ... configuration existante ...
    environment:
      - DB_HOST=dbms
      - DB_USER=apiprod
      - DB_DATABASE=my_invoice
      - DB_PASSWORD=apiprodpassword
      - FACTURX_SERVICE_URL=http://facturx-service:8000  # ← Ajoutez cette ligne
    env_file:
      - .env
```

## 🔄 Étape 3 : Redémarrer le backend

```bash
# Redémarrer le service api
docker compose restart api

# Vérifier les logs pour voir si la variable est chargée
docker compose logs api | grep -i facturx
```

## ✅ Étape 4 : Vérifier que le backend peut accéder au service Factur-X

```bash
# Tester depuis l'intérieur du conteneur backend
docker compose exec api wget -O- http://facturx-service:8000/health

# Vous devriez voir : {"status":"ok","facturx_available":true}
```

## 🚀 Étape 5 : Pousser le code sur GitLab (si nécessaire)

**Seulement si vous avez modifié le code du backend** (par exemple, le chargement de dotenv dans main.ts).

```bash
# Sur votre PC local
cd C:\Users\berol\OneDrive\Bureau\GROUPE_10_MyInvoice

# Vérifier les changements
git status

# Ajouter les fichiers modifiés
git add .
git commit -m "Ajout service Factur-X et configuration"

# Pousser sur GitLab
git push origin main
```

**Sur le serveur**, si vous utilisez Git pour déployer :

```bash
cd /home/myinvoice/app
git pull origin main
docker compose build api  # Si vous avez modifié le code
docker compose restart api
```

## 🧪 Étape 6 : Tester la génération de PDF

1. **Connectez-vous** à votre application : https://groupe10.glassworks-playground.fr/
2. **Créez et publiez** une facture
3. **Téléchargez le PDF**
4. **Vérifiez les logs** :

```bash
docker compose logs -f api | grep -i facturx
```

**Vous devriez voir :**
```
[FacturX] ✅ PDF Factur-X généré via microservice
```

**Au lieu de :**
```
[FacturX] ⚠️ FACTURX_SERVICE_URL non défini...
```

## 📋 Checklist

- [x] Service Factur-X démarré et fonctionnel
- [ ] Variable `FACTURX_SERVICE_URL=http://facturx-service:8000` ajoutée dans `.env` ou `docker-compose.yml`
- [ ] Backend redémarré
- [ ] Test de connexion depuis le backend vers Factur-X réussi
- [ ] Code poussé sur GitLab (si modifications)
- [ ] Test de génération PDF effectué
- [ ] Logs vérifiés (message de succès)

## ⚠️ Important

**L'URL à utiliser :**
- ✅ **Correct** : `http://facturx-service:8000` (nom du conteneur dans le réseau Docker)
- ❌ **Incorrect** : `http://localhost:8000` (ne fonctionnera pas depuis le conteneur backend)

Les deux conteneurs (`api` et `facturx-service`) communiquent via le réseau Docker `api-network`, donc ils utilisent les noms de conteneurs pour se trouver.
