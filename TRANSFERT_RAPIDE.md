# ⚡ Transfert Rapide - Fichiers Essentiels Uniquement

## 🎯 Solution Simple : Transférer seulement 3 fichiers

### Étape 1 : Annuler le transfert en cours (si nécessaire)

Appuyez sur **Ctrl+C** dans le terminal où `scp` tourne.

### Étape 2 : Transférer uniquement les fichiers essentiels

**Sur votre ordinateur (PowerShell) :**

```powershell
# Se connecter au serveur et créer le dossier
ssh myinvoice@groupe10.glassworks-playground.fr "mkdir -p ~/app/facturx-service"

# Transférer les 3 fichiers essentiels un par un
scp facturx-service\main.py myinvoice@groupe10.glassworks-playground.fr:~/app/facturx-service/
scp facturx-service\requirements.txt myinvoice@groupe10.glassworks-playground.fr:~/app/facturx-service/
scp facturx-service\Dockerfile myinvoice@groupe10.glassworks-playground.fr:~/app/facturx-service/
scp facturx-service\.dockerignore myinvoice@groupe10.glassworks-playground.fr:~/app/facturx-service/
```

Ces 4 commandes vont transférer uniquement les fichiers nécessaires (quelques secondes au lieu de plusieurs minutes).

### Étape 3 : Sur le serveur, construire et démarrer

**Ouvrez un nouveau terminal et connectez-vous :**

```bash
ssh myinvoice@groupe10.glassworks-playground.fr
```

**Puis sur le serveur :**

```bash
# Aller dans le répertoire
cd ~/app

# Vérifier que les fichiers sont là
ls -la facturx-service/

# Vous devriez voir : main.py, requirements.txt, Dockerfile, .dockerignore

# Construire l'image Docker (Docker installera les dépendances)
docker compose build facturx-service

# Démarrer le service
docker compose up -d facturx-service

# Vérifier que ça fonctionne
curl http://localhost:8000/health
```

## ✅ Résultat

- ✅ Transfert rapide (quelques secondes)
- ✅ Docker installera les dépendances proprement
- ✅ Pas de fichiers inutiles transférés

## 📝 Note

**Pourquoi cette méthode est meilleure ?**

1. **Plus rapide** : Seulement 4 petits fichiers au lieu de milliers
2. **Plus propre** : Docker réinstallera les dépendances dans un environnement isolé
3. **Plus fiable** : Pas de conflits avec votre environnement Python local

---

**Commande complète en une fois (PowerShell) :**

```powershell
ssh myinvoice@groupe10.glassworks-playground.fr "mkdir -p ~/app/facturx-service"; scp facturx-service\main.py facturx-service\requirements.txt facturx-service\Dockerfile facturx-service\.dockerignore myinvoice@groupe10.glassworks-playground.fr:~/app/facturx-service/
```
