# 🗄️ Déploiement IBAN/BIC - Local et VPS

## ✅ Oui, il faut exécuter la commande dans les DEUX environnements

Vous avez **deux bases de données séparées** :
1. **Base de données locale** (sur votre PC)
2. **Base de données de production** (sur le VPS)

Il faut ajouter les colonnes dans **les deux**.

---

## 🖥️ 1. BASE DE DONNÉES LOCALE

### Option A : Via Docker Compose (si vous utilisez Docker en local)

```bash
# Se connecter au conteneur MySQL/MariaDB
docker compose exec dbms mysql -u root -p my_invoice

# OU si votre mot de passe est dans une variable d'environnement
docker compose exec dbms mysql -u root -prootpassword my_invoice
```

### Option B : Via MySQL directement (si installé en local)

```bash
# Se connecter à MySQL
mysql -u root -p my_invoice

# OU avec les identifiants de votre .env
mysql -u root -prootpassword -h localhost my_invoice
```

### Commandes SQL à exécuter

```sql
-- Vérifier que vous êtes sur la bonne base
SELECT DATABASE();

-- Ajouter les colonnes
ALTER TABLE `Client` 
ADD COLUMN `iban` VARCHAR(34) NULL COMMENT 'IBAN du client pour les paiements',
ADD COLUMN `bic` VARCHAR(11) NULL COMMENT 'BIC (SWIFT) du client pour les paiements';

-- Vérifier que les colonnes ont été ajoutées
DESCRIBE `Client`;

-- Quitter
EXIT;
```

---

## 🌐 2. BASE DE DONNÉES VPS (Production)

### Se connecter au serveur

```bash
# Via SSH
ssh myinvoice@groupe10.glassworks-playground.fr

# OU avec root
ssh root@163.172.177.85
```

### Se connecter à la base de données

**Option A : Via Docker Compose (recommandé)**

```bash
# Aller dans le répertoire de l'application
cd /home/myinvoice/app

# Se connecter au conteneur MySQL/MariaDB
docker compose exec dbms mysql -u root -p my_invoice

# OU avec le mot de passe depuis la variable d'environnement
docker compose exec dbms mysql -u root -p${MYSQL_ROOT_PASSWORD} my_invoice
```

**Option B : Via MySQL directement (si MySQL est installé sur le serveur)**

```bash
# Se connecter à MySQL
mysql -u root -p my_invoice

# OU avec les identifiants
mysql -u apiprod -papiprodpassword -h localhost my_invoice
```

### Commandes SQL à exécuter

```sql
-- Vérifier que vous êtes sur la bonne base
SELECT DATABASE();

-- ⚠️ IMPORTANT : Faire une sauvegarde avant !
-- (Voir section "Sauvegarde" ci-dessous)

-- Ajouter les colonnes
ALTER TABLE `Client` 
ADD COLUMN `iban` VARCHAR(34) NULL COMMENT 'IBAN du client pour les paiements',
ADD COLUMN `bic` VARCHAR(11) NULL COMMENT 'BIC (SWIFT) du client pour les paiements';

-- Vérifier que les colonnes ont été ajoutées
DESCRIBE `Client`;

-- Voir un exemple
SELECT id, nom, iban, bic FROM `Client` LIMIT 5;

-- Quitter
EXIT;
```

---

## 💾 Sauvegarde (Recommandé avant modification)

### Sur le VPS (Production)

```bash
# Via Docker
docker compose exec dbms mysqldump -u root -p${MYSQL_ROOT_PASSWORD} my_invoice > backup_before_iban_bic_$(date +%Y%m%d_%H%M%S).sql

# OU sauvegarder dans un dossier spécifique
docker compose exec dbms mysqldump -u root -p${MYSQL_ROOT_PASSWORD} my_invoice > /home/myinvoice/backups/backup_before_iban_bic_$(date +%Y%m%d_%H%M%S).sql
```

### En local

```bash
# Via Docker
docker compose exec dbms mysqldump -u root -prootpassword my_invoice > backup_local_before_iban_bic_$(date +%Y%m%d_%H%M%S).sql
```

---

## ✅ Vérification après exécution

### Vérifier que les colonnes existent

```sql
-- Voir les colonnes IBAN et BIC
SHOW COLUMNS FROM `Client` LIKE 'iban';
SHOW COLUMNS FROM `Client` LIKE 'bic';

-- Voir toutes les colonnes de la table
SHOW COLUMNS FROM `Client`;
```

Vous devriez voir :
- `iban` VARCHAR(34) NULL
- `bic` VARCHAR(11) NULL

---

## 🔄 Ordre d'exécution recommandé

1. **D'abord en LOCAL** (pour tester)
   - Exécuter la commande SQL
   - Tester l'application localement
   - Vérifier que tout fonctionne

2. **Ensuite en PRODUCTION** (VPS)
   - Faire une sauvegarde
   - Exécuter la commande SQL
   - Redémarrer le backend
   - Tester l'application en production

---

## ⚠️ Important

- **Les colonnes sont NULL par défaut** : Les clients existants ne seront pas affectés
- **Pas de perte de données** : Cette opération est sûre
- **Temps d'exécution** : Quelques secondes seulement
- **Pas besoin de redémarrer la base de données** : Les changements sont immédiats

---

## 🚀 Après avoir ajouté les colonnes

1. **Redémarrer le backend** pour qu'il prenne en compte les nouvelles colonnes :
   ```bash
   # En local
   npm run start:dev
   
   # Sur le VPS
   docker compose restart api
   ```

2. **Tester** :
   - Créer un client avec IBAN/BIC
   - Modifier un client pour ajouter IBAN/BIC
   - Créer une facture et vérifier le préremplissage
   - Générer un PDF et vérifier l'affichage

---

## 📝 Résumé des commandes

### Local
```bash
docker compose exec dbms mysql -u root -prootpassword my_invoice
```
Puis :
```sql
ALTER TABLE `Client` ADD COLUMN `iban` VARCHAR(34) NULL, ADD COLUMN `bic` VARCHAR(11) NULL;
```

### VPS
```bash
cd /home/myinvoice/app
docker compose exec dbms mysql -u root -p${MYSQL_ROOT_PASSWORD} my_invoice
```
Puis :
```sql
ALTER TABLE `Client` ADD COLUMN `iban` VARCHAR(34) NULL, ADD COLUMN `bic` VARCHAR(11) NULL;
```
