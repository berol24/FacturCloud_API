# Configuration du service Factur-X

## ✅ Vérification de la configuration

### État actuel

**Variable `FACTURX_SERVICE_URL` :**
- ❌ **NON DÉFINIE** dans les fichiers d'environnement
- ✅ **UTILISÉE** dans le code (`src/factures/facture.controller.ts` ligne 801)
- ⚠️ **COMPORTEMENT ACTUEL** : Si non définie, le PDF est généré sans enveloppe Factur-X (non conforme PDF/A-3)

### Code de vérification

Le code vérifie déjà si la variable est définie :

```typescript
const facturxUrl = process.env.FACTURX_SERVICE_URL;

if (facturxUrl) {
  // Appel au microservice Factur-X
} else {
  console.warn('[FacturX] ⚠️ FACTURX_SERVICE_URL non défini, envoi du PDF visuel sans enveloppe Factur-X');
}
```

## 🔧 Configuration requise

### Option 1 : Fichier `.env` (Recommandé pour le développement)

Créez un fichier `.env` à la racine du projet avec :

```env
# Configuration du service Factur-X
FACTURX_SERVICE_URL=http://localhost:8000
```

### Option 2 : Variables d'environnement système

Définissez la variable avant de lancer l'application :

**Linux/Mac :**
```bash
export FACTURX_SERVICE_URL=http://localhost:8000
npm run start:dev
```

**Windows PowerShell :**
```powershell
$env:FACTURX_SERVICE_URL="http://localhost:8000"
npm run start:dev
```

**Windows CMD :**
```cmd
set FACTURX_SERVICE_URL=http://localhost:8000
npm run start:dev
```

### Option 3 : Docker Compose

Ajoutez le service Factur-X et la variable d'environnement dans `docker-compose.dev.yml` :

```yaml
services:
  vscode_invoice_api:
    # ... configuration existante ...
    environment:
      - FACTURX_SERVICE_URL=http://facturx-service:8000
    
  facturx-service:
    build: ./facturx-service
    ports:
      - "8000:8000"
    networks:
      - api-network
```

## 📋 Variables d'environnement complètes

Voici toutes les variables d'environnement utilisées dans le projet :

```env
# Base de données
DB_HOST=dbms
DB_PORT=3306
DB_USER=root
DB_PASSWORD=rootpassword
DB_DATABASE=my_invoice

# JWT
JWT_SECRET=change_this_in_env
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Serveur
PORT=3000
NODE_ENV=development

# Stockage PDF
PDF_STORAGE_DIR=/home/dev/storage/pdfs

# Service Factur-X (OBLIGATOIRE pour générer des PDF conformes)
FACTURX_SERVICE_URL=http://localhost:8000
```

## 🚀 Démarrage du service Factur-X

### 1. Installer les dépendances Python

```bash
cd facturx-service
pip install -r requirements.txt
```

### 2. Démarrer le service

```bash
cd facturx-service
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Vérifier que le service fonctionne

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

## ✅ Vérification de la configuration

### Test 1 : Vérifier que la variable est définie

Dans votre terminal, lancez :

```bash
# Linux/Mac
echo $FACTURX_SERVICE_URL

# Windows PowerShell
echo $env:FACTURX_SERVICE_URL

# Windows CMD
echo %FACTURX_SERVICE_URL%
```

### Test 2 : Vérifier dans les logs NestJS

Lors de la génération d'un PDF, vous devriez voir dans les logs :

**Si configuré :**
```
[FacturX] ✅ PDF Factur-X généré via microservice
```

**Si non configuré :**
```
[FacturX] ⚠️ FACTURX_SERVICE_URL non défini, envoi du PDF visuel sans enveloppe Factur-X
```

### Test 3 : Tester l'endpoint de santé

```bash
curl http://localhost:8000/health
```

## ⚠️ Important

**Sans `FACTURX_SERVICE_URL` configurée :**
- ❌ Les PDF générés ne seront **PAS conformes PDF/A-3**
- ❌ Les factures seront **rejetées** par Chorus Pro / PEPPOL
- ⚠️ Le PDF sera généré mais sans enveloppe Factur-X

**Avec `FACTURX_SERVICE_URL` configurée :**
- ✅ Les PDF générés seront **conformes PDF/A-3**
- ✅ Les factures seront **acceptées** par Chorus Pro / PEPPOL
- ✅ Le XML sera correctement intégré dans le PDF

## 🔍 Dépannage

### Le service Factur-X ne répond pas

1. Vérifiez que le service est démarré :
   ```bash
   curl http://localhost:8000/health
   ```

2. Vérifiez les logs du service Python

3. Vérifiez que le port 8000 n'est pas utilisé par un autre service

### La variable n'est pas prise en compte

1. Vérifiez que le fichier `.env` est à la racine du projet
2. Redémarrez le serveur NestJS après avoir modifié `.env`
3. Vérifiez que la variable est bien exportée dans votre shell

### Erreur "fetch non disponible"

Assurez-vous d'utiliser Node.js >= 18 (qui inclut fetch nativement) ou installez `node-fetch` :

```bash
npm install node-fetch
```

## 📝 Notes

- Le service Factur-X doit être démarré **avant** le backend NestJS
- En production, utilisez une URL complète (ex: `https://facturx.example.com`)
- Le service Factur-X peut être déployé séparément du backend NestJS
