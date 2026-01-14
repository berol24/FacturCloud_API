# ⚡ Déploiement Rapide - Service Factur-X

## 🎯 Résumé en 5 étapes

### 1️⃣ Se connecter au serveur

**Sur votre ordinateur local :**
```bash
ssh myinvoice@groupe10.glassworks-playground.fr
```

### 2️⃣ Transférer les fichiers (dans un NOUVEAU terminal sur votre PC)

**Sur votre ordinateur local (nouveau terminal) :**
```bash
cd C:\Users\berol\OneDrive\Bureau\GROUPE_10_MyInvoice
scp -r facturx-service myinvoice@groupe10.glassworks-playground.fr:~/app/
```

### 3️⃣ Sur le serveur : Construire et démarrer

**Sur le serveur (dans le terminal SSH) :**
```bash
cd ~/app
docker compose build facturx-service
docker compose up -d facturx-service
curl http://localhost:8000/health
```

### 4️⃣ Configurer le backend

**Sur le serveur :**
```bash
# Éditer le docker-compose.yml ou .env pour ajouter :
# FACTURX_SERVICE_URL=http://facturx-service:8000

nano docker-compose.yml
# OU
nano .env

# Puis redémarrer le backend
docker compose restart api
```

### 5️⃣ Vérifier

**Sur le serveur :**
```bash
docker compose logs -f api | grep FacturX
```

---

## 📍 Où exécuter les commandes ?

- **Sur votre PC** : Commandes avec `scp` et `ssh`
- **Sur le serveur** : Toutes les autres commandes (après `ssh`)

---

## ✅ Test Final

1. Allez sur https://groupe10.glassworks-playground.fr/
2. Créez et publiez une facture
3. Téléchargez le PDF
4. Vérifiez les logs : vous devriez voir `✅ PDF Factur-X généré via microservice`
