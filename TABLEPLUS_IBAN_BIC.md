# 🎨 Ajouter IBAN/BIC avec TablePlus

## ✅ Oui, vous pouvez utiliser TablePlus directement !

C'est même **plus simple** que la ligne de commande.

---

## 🖥️ 1. BASE DE DONNÉES LOCALE

### Se connecter à la base locale dans TablePlus

1. **Ouvrir TablePlus**
2. **Créer une nouvelle connexion** (ou utiliser une existante)
3. **Paramètres de connexion** :
   - **Type** : MySQL ou MariaDB
   - **Host** : `localhost` ou `127.0.0.1`
   - **Port** : `3306` (ou le port configuré dans votre docker-compose)
   - **User** : `root`
   - **Password** : `rootpassword` (ou celui de votre `.env`)
   - **Database** : `my_invoice`

### Exécuter la commande SQL

1. **Ouvrir l'onglet SQL** (ou appuyer sur `Cmd/Ctrl + E`)
2. **Coller cette commande** :
   ```sql
   ALTER TABLE `Client` 
   ADD COLUMN `iban` VARCHAR(34) NULL COMMENT 'IBAN du client pour les paiements',
   ADD COLUMN `bic` VARCHAR(11) NULL COMMENT 'BIC (SWIFT) du client pour les paiements';
   ```
3. **Exécuter** (appuyer sur `Cmd/Ctrl + Enter`)
4. **Vérifier** : Cliquer sur la table `Client` et voir les nouvelles colonnes

---

## 🌐 2. BASE DE DONNÉES VPS (Production)

### Se connecter au serveur dans TablePlus

1. **Ouvrir TablePlus**
2. **Créer une nouvelle connexion**
3. **Paramètres de connexion** :
   - **Type** : MySQL ou MariaDB
   - **Host** : `163.172.177.85` (ou `groupe10.glassworks-playground.fr`)
   - **Port** : `7100` (port externe configuré dans votre docker-compose)
   - **User** : `root` (ou `apiprod`)
   - **Password** : Le mot de passe de votre base de données
   - **Database** : `my_invoice`
   - **SSH** (optionnel) : Si vous préférez passer par SSH
     - **SSH Host** : `163.172.177.85`
     - **SSH User** : `myinvoice` ou `root`
     - **SSH Port** : `22`
     - **SSH Key** : Votre clé SSH privée

### Exécuter la commande SQL

1. **Ouvrir l'onglet SQL**
2. **Coller la même commande** :
   ```sql
   ALTER TABLE `Client` 
   ADD COLUMN `iban` VARCHAR(34) NULL COMMENT 'IBAN du client pour les paiements',
   ADD COLUMN `bic` VARCHAR(11) NULL COMMENT 'BIC (SWIFT) du client pour les paiements';
   ```
3. **Exécuter** (`Cmd/Ctrl + Enter`)
4. **Vérifier** : Voir les nouvelles colonnes dans la table `Client`

---

## 🔍 Vérification dans TablePlus

### Vérifier que les colonnes ont été ajoutées

1. **Cliquer sur la table `Client`** dans le panneau de gauche
2. **Ouvrir l'onglet "Structure"** ou "Columns"
3. **Vérifier** que vous voyez :
   - `iban` VARCHAR(34) NULL
   - `bic` VARCHAR(11) NULL

### Voir les données

1. **Cliquer sur la table `Client`**
2. **Ouvrir l'onglet "Data"**
3. **Voir les colonnes** `iban` et `bic` (elles seront NULL pour les clients existants)

---

## 💡 Astuces TablePlus

### Sauvegarde avant modification

1. **Clic droit sur la base de données** `my_invoice`
2. **Export** → **SQL Dump**
3. **Sauvegarder** le fichier (ex: `backup_before_iban_bic.sql`)

### Exécuter plusieurs commandes

Vous pouvez exécuter plusieurs commandes en une fois :

```sql
-- Vérifier la base actuelle
SELECT DATABASE();

-- Ajouter les colonnes
ALTER TABLE `Client` 
ADD COLUMN `iban` VARCHAR(34) NULL,
ADD COLUMN `bic` VARCHAR(11) NULL;

-- Vérifier que les colonnes existent
SHOW COLUMNS FROM `Client` LIKE 'iban';
SHOW COLUMNS FROM `Client` LIKE 'bic';
```

---

## ⚠️ Important

- **Faites une sauvegarde** avant de modifier la base de production
- **Vérifiez** que vous êtes sur la bonne base de données
- **Testez d'abord en local** avant de faire en production

---

## 🎯 Résumé

1. **Ouvrir TablePlus**
2. **Se connecter** à la base de données (locale ou VPS)
3. **Ouvrir l'onglet SQL**
4. **Coller la commande** :
   ```sql
   ALTER TABLE `Client` 
   ADD COLUMN `iban` VARCHAR(34) NULL,
   ADD COLUMN `bic` VARCHAR(11) NULL;
   ```
5. **Exécuter** (`Cmd/Ctrl + Enter`)
6. **Vérifier** dans la structure de la table

C'est tout ! 🎉
