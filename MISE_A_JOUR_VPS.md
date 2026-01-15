# 🚀 Guide de Mise à Jour du VPS

## 📋 Étapes pour mettre à jour votre VPS

### Option 1 : Mise à jour via Git (Recommandé)

#### 1️⃣ Pousser vos modifications sur Git

**Sur votre PC local :**
```bash
cd C:\Users\berol\OneDrive\Bureau\GROUPE_10_MyInvoice
git add .
git commit -m "Mise à jour: corrections PDF et Factur-X"
git push origin main
```

#### 2️⃣ Se connecter au serveur

**Sur votre PC local :**
```bash
ssh myinvoice@groupe10.glassworks-playground.fr
# ou
ssh root@163.172.177.85
```

#### 3️⃣ Sur le serveur : Récupérer les modifications

**Sur le serveur (dans le terminal SSH) :**
```bash
cd ~/app
# ou
cd /home/myinvoice/app

# Récupérer les dernières modifications
git pull origin main
```

#### 4️⃣ Reconstruire les images Docker (si nécessaire)

**Sur le serveur :**
```bash
# Si vous avez modifié le code backend
docker compose build api

# Si vous avez modifié le service Factur-X
docker compose build facturx-service

# Ou reconstruire tout
docker compose build
```

#### 5️⃣ Redémarrer les services

**Sur le serveur :**
```bash
# Redémarrer uniquement le backend
docker compose restart api

# Ou redémarrer tous les services
docker compose restart

# Ou recréer les conteneurs (si changements importants)
docker compose up -d --force-recreate
```

#### 6️⃣ Vérifier que tout fonctionne

**Sur le serveur :**
```bash
# Vérifier les services
docker compose ps

# Vérifier les logs du backend
docker compose logs -f api | grep -i "FacturX\|PDF\|Error"

# Vérifier le service Factur-X
curl http://localhost:8000/health
```

---

### Option 2 : Mise à jour manuelle (sans Git)

#### 1️⃣ Transférer les fichiers modifiés

**Sur votre PC local (nouveau terminal) :**
```bash
cd C:\Users\berol\OneDrive\Bureau\GROUPE_10_MyInvoice

# Transférer le code backend modifié
scp -r src myinvoice@groupe10.glassworks-playground.fr:~/app/

# Transférer le service Factur-X (si modifié)
scp -r facturx-service myinvoice@groupe10.glassworks-playground.fr:~/app/

# Transférer docker-compose.yml (si modifié)
scp docker-compose.yml myinvoice@groupe10.glassworks-playground.fr:~/app/
```

#### 2️⃣ Sur le serveur : Reconstruire et redémarrer

**Sur le serveur (dans le terminal SSH) :**
```bash
cd ~/app

# Reconstruire les images
docker compose build api
docker compose build facturx-service

# Redémarrer les services
docker compose restart api facturx-service
```

---

## 🔍 Vérifications après mise à jour

### 1. Vérifier que les services sont démarrés

```bash
docker compose ps
```

Vous devriez voir tous les services avec le statut "Up".

### 2. Vérifier les logs

```bash
# Logs du backend
docker compose logs api --tail=50

# Logs du service Factur-X
docker compose logs facturx-service --tail=50

# Logs en temps réel
docker compose logs -f api
```

### 3. Tester l'application

1. Allez sur https://app.groupe10.glassworks-playground.fr/
2. Connectez-vous
3. Créez ou modifiez une facture
4. Téléchargez le PDF
5. Vérifiez que le PDF contient le XML Factur-X (ouvrir dans Adobe Reader et chercher les pièces jointes)

---

## ⚠️ En cas de problème

### Redémarrer complètement

```bash
cd ~/app
docker compose down
docker compose up -d
```

### Voir les erreurs

```bash
# Toutes les erreurs
docker compose logs | grep -i error

# Erreurs du backend
docker compose logs api | grep -i error

# Erreurs du service Factur-X
docker compose logs facturx-service | grep -i error
```

### Rollback (revenir en arrière)

```bash
cd ~/app
git log  # Voir les commits précédents
git checkout <commit-hash>  # Revenir à un commit précédent
docker compose build
docker compose restart
```

---

## 📝 Checklist de mise à jour

- [ ] Code poussé sur Git (si Option 1)
- [ ] Connecté au serveur via SSH
- [ ] Modifications récupérées (`git pull` ou `scp`)
- [ ] Images Docker reconstruites
- [ ] Services redémarrés
- [ ] Services vérifiés (`docker compose ps`)
- [ ] Logs vérifiés (pas d'erreurs)
- [ ] Application testée (création/téléchargement de facture)
- [ ] PDF Factur-X vérifié (XML en pièce jointe)

---

## 🎯 Commandes rapides (copier-coller)

```bash
# 1. Se connecter
ssh myinvoice@groupe10.glassworks-playground.fr

# 2. Aller dans le dossier
cd ~/app

# 3. Récupérer les modifications
git pull origin main

# 4. Reconstruire et redémarrer
docker compose build api facturx-service
docker compose restart api facturx-service

# 5. Vérifier
docker compose ps
docker compose logs api --tail=20
```
