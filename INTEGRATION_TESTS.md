# Tests d'Intégration

## Configuration

Les tests d'intégration sont configurés pour s'exécuter contre une base de données MariaDB dédiée aux tests.

### Fichiers de configuration

- `test/setup.ts` - Configuration d'initialisation de la base de données de test (s'exécute avant chaque test)
- `test/jest-integration.json` - Configuration Jest pour les tests d'intégration
- `src/app.entities.ts` - Registre centralisé de toutes les entités TypeORM
- `test/init-test-db.ts` - Script d'initialisation de la base de données de test

### Environnement de test

Lors de l'exécution des tests d'intégration:
- Une base de données `my_invoice_test` est créée/réinitialisée
- Un utilisateur de test `api-test` avec mot de passe `testpassword` est créé
- Les permissions appropriées sont accordées à cet utilisateur
- Le schéma de la base de données est synchronisé avec les entités TypeORM
- Tous les fichiers `*.int-spec.ts` sont exécutés

## Commandes

### Initialiser la base de données de test (une seule fois ou avant les tests)
```bash
npm run db:test:init
```

### Exécuter tous les tests unitaires
```bash
npm test
```

### Exécuter tous les tests d'intégration
```bash
npm run test:integration
```

### Exécuter les tests d'intégration avec couverture de code
```bash
npm run test:integration:cov
```

### Exécuter tous les tests (unitaires + intégration avec rapport de couverture)
```bash
npm run test:all
```

## Flux de test

1. **Avant chaque suite de tests d'intégration:**
   - `test/setup.ts` s'exécute automatiquement (configuré dans `jest-integration.json`)
   - La base de données de test est réinitialisée (toutes les tables sont supprimées et recréées)
   - L'utilisateur de test est créé avec les droits appropriés
   - Les entités TypeORM sont synchronisées dans la base de données

2. **Pendant les tests:**
   - Les tests accèdent à la base de données via l'utilisateur `api-test`
   - Les données sont persistées dans la base réelle
   - Les relations entre entités sont testées en conditions réelles

3. **Après les tests:**
   - La base de données reste intacte (elle sera réinitialisée avant la prochaine suite de tests)

## Structure des tests d'intégration

Les tests d'intégration sont nommés avec le suffixe `.int-spec.ts` et se trouvent dans les dossiers des modules:

- `src/factures/facture.int-spec.ts` - Tests d'intégration du service Facture
  - ✅ Créer une facture minimale avec totaux à 0
  - ✅ Créer une facture et ajouter des articles
  - ✅ Récupérer toutes les factures
  - ✅ Chercher une facture par ID

- `src/articles/article.int-spec.ts` - Tests d'intégration du service Article
  - ✅ Créer un article avec tous les champs
  - ✅ Créer avec décimaux (prix_unitaire, tva)
  - ✅ Récupérer tous les articles
  - ✅ Chercher par ID
  - ✅ Mettre à jour un article
  - ✅ Supprimer un article

- `src/paiements/paiement.int-spec.ts` - Tests d'intégration du service Paiement
  - ✅ Créer un paiement avec tous les champs
  - ✅ Tester différents moyens de paiement
  - ✅ Rejeter un paiement avec une facture inexistante
  - ✅ Chercher par ID et par factureId

## Couverture de code

Le rapport de couverture est généré dans le dossier `coverage/` après l'exécution des tests avec `--coverage`.

Les fichiers de rapport incluent:
- `coverage/index.html` - Rapport HTML interactif
- `coverage/cobertura-coverage.xml` - Format XML pour les outils CI/CD
- Sortie texte dans la console

### Ignorer le dossier coverage
Le dossier `coverage/` est déjà listé dans `.gitignore` et ne doit pas être committé.

## Base de données

### Connexion aux bases de données

**Base de développement:**
- Host: `dbms`
- User: `root`
- Password: `rootpassword`
- Database: `my_invoice`

**Base de tests:**
- Host: `dbms`
- User: `api-test`
- Password: `testpassword`
- Database: `my_invoice_test`

### Scripts d'initialisation

1. **test/init-test-db.ts** - Script Node.js pour initialiser la base de test
   ```bash
   npm run db:test:init
   ```
   - Crée la base `my_invoice_test`
   - Crée l'utilisateur `api-test`
   - Synchronise le schéma
   - Accorde les droits appropriés

2. **test/init-test-db.sql** - Script SQL brut pour initialisation manuelle

3. **init-test-db.sh** - Script bash pour initialisation depuis le terminal

## Points d'attention

1. **Données de test**: Les tests utilisent une base de données dédiée qui est réinitialisée avant chaque suite de tests pour garantir l'isolation
2. **Isolation**: Les tests unitaires et d'intégration s'exécutent de manière indépendante
3. **Performance**: Les tests d'intégration sont plus lents que les tests unitaires car ils utilisent une base de données réelle
4. **Ordre des tests**: Les tests d'intégration peuvent être dépendants de l'ordre d'exécution - évitez de compter sur un ordre spécifique
5. **Variables d'environnement**: Le fichier `test/setup.ts` définit automatiquement les variables d'environnement pour utiliser la base de test

## Dépannage

### Erreur: "Cannot find module"
Assurez-vous que TypeScript et les dépendances sont installées:
```bash
npm install
```

### Erreur: "Connection refused"
Vérifiez que le conteneur MariaDB est en cours d'exécution:
```bash
docker-compose -f docker-compose.dev.yml ps
```

### Erreur: "User already exists"
C'est normal, l'utilisateur de test persiste entre les exécutions. Le setup gère cela automatiquement.

### Erreur: "Database my_invoice_test doesn't exist"
Exécutez d'abord l'initialisation:
```bash
npm run db:test:init
```
