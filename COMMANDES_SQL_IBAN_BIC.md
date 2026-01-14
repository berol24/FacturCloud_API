# 📋 Commandes SQL pour Ajouter IBAN et BIC

## 🎯 Objectif

Ajouter les colonnes `iban` et `bic` à la table `Client` dans la base de données.

## ✅ Option 1 : Utiliser la Migration TypeORM (Recommandé)

Si vous utilisez TypeORM avec les migrations, exécutez :

```bash
# Sur le serveur ou en local
npm run migration:run
```

La migration `1767000000000-AddIbanBicToClient.ts` sera exécutée automatiquement.

## ✅ Option 2 : Commandes SQL Manuelles

Si vous préférez exécuter les commandes SQL directement :

### Sur le serveur (via SSH)

```bash
# Se connecter à la base de données
mysql -u root -p my_invoice

# OU si vous utilisez Docker
docker compose exec dbms mysql -u root -p${MYSQL_ROOT_PASSWORD} my_invoice
```

### Commandes SQL à exécuter

```sql
-- Ajouter les colonnes IBAN et BIC
ALTER TABLE `Client` 
ADD COLUMN `iban` VARCHAR(34) NULL COMMENT 'IBAN du client pour les paiements',
ADD COLUMN `bic` VARCHAR(11) NULL COMMENT 'BIC (SWIFT) du client pour les paiements';

-- Vérifier que les colonnes ont été ajoutées
DESCRIBE `Client`;

-- Voir un exemple de structure
SELECT id, nom, iban, bic FROM `Client` LIMIT 5;
```

## 🔍 Vérification

Après avoir exécuté les commandes, vérifiez que les colonnes existent :

```sql
-- Voir la structure de la table
SHOW COLUMNS FROM `Client` LIKE 'iban';
SHOW COLUMNS FROM `Client` LIKE 'bic';

-- Voir toutes les colonnes
SHOW COLUMNS FROM `Client`;
```

Vous devriez voir :
- `iban` VARCHAR(34) NULL
- `bic` VARCHAR(11) NULL

## 📝 Notes

- **IBAN** : Format international (15-34 caractères), exemple : `FR76 1234 5678 9012 3456 7890 123`
- **BIC** : Code SWIFT (8-11 caractères), exemple : `BNPAFRPPXXX`
- Les colonnes sont **NULL** par défaut, donc les clients existants ne seront pas affectés
- Vous pouvez mettre à jour les clients existants avec :

```sql
-- Exemple de mise à jour (remplacez par vos vraies valeurs)
UPDATE `Client` 
SET iban = 'FR76 1234 5678 9012 3456 7890 123', 
    bic = 'BNPAFRPPXXX' 
WHERE id = 1;
```

## ⚠️ Important

**Avant d'exécuter les commandes SQL :**

1. **Faites une sauvegarde** de votre base de données :
   ```bash
   mysqldump -u root -p my_invoice > backup_before_iban_bic.sql
   ```

2. **Testez d'abord** sur une base de données de développement si possible

3. **Vérifiez** que vous êtes sur la bonne base de données :
   ```sql
   SELECT DATABASE();
   ```

## 🔄 Rollback (si nécessaire)

Si vous devez annuler les changements :

```sql
ALTER TABLE `Client` 
DROP COLUMN `iban`,
DROP COLUMN `bic`;
```
