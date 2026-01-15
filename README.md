# MyInvoice API - Backend NestJS

API REST complète pour la gestion de factures électroniques avec support Factur-X (PDF/A-3 + XML EN 16931).

## Table des matières

- [Fonctionnalités](#fonctionnalités)
- [Technologies](#technologies)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Configuration](#configuration)
- [Démarrage](#démarrage)
- [API Documentation](#api-documentation)
- [Structure du projet](#structure-du-projet)
- [Base de données](#base-de-données)
- [Déploiement](#déploiement)
- [Tests](#tests)
- [Auteurs](#auteurs)

## Fonctionnalités

- **Authentification JWT** : Login, refresh token, logout
- **Gestion des utilisateurs** : Création, modification, gestion des rôles
- **Gestion des entreprises** : Multi-entreprises avec affiliations utilisateurs
- **Gestion des clients** : CRUD complet avec IBAN/BIC
- **Gestion des articles** : Catalogue de produits/services
- **Gestion des factures** : Création, édition, publication, historique
- **Gestion des paiements** : Suivi complet des paiements avec mise à jour automatique du statut
  - Enregistrement de paiements (chèque, virement, carte, autre)
  - Calcul automatique du montant restant à payer
  - Mise à jour automatique du statut (non_paye, partiellement_paye, paye)
  - Validation pour empêcher les surpaiements
  - Suppression de paiements avec recalcul automatique
- **Génération PDF** : Factures au format A4 professionnel
- **Factur-X** : Conformité PDF/A-3 avec XML EN 16931 intégré
- **Stockage PDF** : Sauvegarde automatique avec hash SHA-256
- **Conditions générales** : Gestion des CGV et conditions de paiement
- **Recherche SIRET** : Préremplissage automatique via API gouvernementale

## Technologies

- **Framework** : NestJS 11.x
- **Langage** : TypeScript 5.7
- **Base de données** : MySQL/MariaDB avec TypeORM
- **Authentification** : JWT (Passport)
- **PDF** : PDFKit + pdf-lib
- **Documentation API** : Swagger/OpenAPI
- **Validation** : class-validator, class-transformer
- **Tests** : Jest

## Prérequis

- Node.js >= 18.x
- npm >= 9.x
- MySQL/MariaDB >= 10.5
- Docker & Docker Compose (optionnel, pour le déploiement)

## Installation

### 1. Cloner le projet

```bash
git clone <repository-url>
cd GROUPE_10_MyInvoice
```

### 2. Installer les dépendances

```bash
npm install
```

### 3. Configuration de l'environnement

Créer un fichier `.env` à la racine du projet :

```env
# Base de données
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=votre_mot_de_passe
DB_DATABASE=my_invoice

# JWT
JWT_SECRET=votre_cle_secrete_tres_longue_et_aleatoire
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Serveur
PORT=3000
NODE_ENV=development

# Stockage PDF
PDF_STORAGE_DIR=./storage/pdfs

# Service Factur-X (optionnel)
FACTURX_SERVICE_URL=http://localhost:8000
```

### 4. Générer une clé JWT secrète

**Linux/Mac :**
```bash
openssl rand -base64 32
```

**Windows PowerShell :**
```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

### 5. Créer la base de données

```sql
CREATE DATABASE my_invoice CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 6. Exécuter les migrations

```bash
npm run migration:run
```

## Démarrage

### Mode développement

```bash
npm run start:dev
```

L'API sera accessible sur `http://localhost:3000`

### Mode production

```bash
npm run build
npm run start:prod
```

## API Documentation

Une fois l'application démarrée, la documentation Swagger est disponible sur :

```
http://localhost:3000/docs
```

### Endpoints principaux

- `POST /auth/login` - Connexion utilisateur
- `POST /auth/refresh` - Rafraîchir le token
- `POST /auth/logout` - Déconnexion
- `GET /users` - Liste des utilisateurs
- `GET /clients` - Liste des clients
- `POST /clients` - Créer un client
- `GET /articles` - Liste des articles
- `POST /articles` - Créer un article
- `GET /invoices` - Liste des factures
- `POST /invoices` - Créer une facture
- `GET /invoices/:id/pdf` - Télécharger le PDF d'une facture
- `GET /invoices/:id/xml` - Générer le XML Factur-X
- `POST /paiements` - Créer un paiement
- `GET /paiements/info/:factureId` - Informations de paiement d'une facture
- `GET /paiements/facture/:factureId` - Liste des paiements d'une facture
- `DELETE /paiements/:id` - Supprimer un paiement
- `PATCH /paiements/facture/:factureId/status` - Mettre à jour manuellement le statut de paiement

## Structure du projet

```
src/
├── auth/              # Module d'authentification
│   ├── jwt-auth.guard.ts
│   └── jwt.strategy.ts
├── clients/           # Module clients
│   ├── client.controller.ts
│   ├── client.service.ts
│   └── client.module.ts
├── factures/          # Module factures
│   ├── facture.controller.ts
│   ├── facture.service.ts
│   └── facture.module.ts
├── articles/          # Module articles
├── users/             # Module utilisateurs
├── paiements/         # Module paiements
│   ├── paiement.controller.ts
│   ├── paiement.service.ts
│   └── paiement.module.ts
├── dto/               # Data Transfer Objects
├── entities/          # Entités TypeORM
├── migrations/        # Migrations de base de données
├── utils/             # Utilitaires
└── main.ts            # Point d'entrée
```

## Base de données

### Entités principales

- **User** : Utilisateurs de l'application
- **Client** : Entreprises/clients (avec IBAN/BIC)
- **Article** : Produits/services
- **Facture** : Factures avec articles associés (avec statut de paiement)
- **Paiement** : Paiements enregistrés pour les factures
- **PDF** : Métadonnées des PDF générés
- **Condition** : Conditions générales et de paiement

### Migrations

Générer une nouvelle migration :
```bash
npm run migration:generate -- -n NomDeLaMigration
```

Exécuter les migrations :
```bash
npm run migration:run
```

Revenir en arrière :
```bash
npm run migration:revert
```

## Déploiement

### Avec Docker Compose

```bash
# Construire les images
docker compose -f docker-compose.prod.yml build

# Démarrer les services
docker compose -f docker-compose.prod.yml up -d

# Vérifier les logs
docker compose -f docker-compose.prod.yml logs -f
```

### Services Docker

- **backend** : API NestJS (port 3000)
- **dbms** : MySQL/MariaDB (port 3306)
- **facturx-service** : Service Python Factur-X (port 8000)

## Tests

### Tests unitaires

```bash
npm run test
```

### Tests d'intégration

```bash
npm run test:integration
```

### Tests E2E

```bash
npm run test:e2e
```

### Tous les tests avec couverture

```bash
npm run test:all
```

## Scripts disponibles

- `npm run build` - Compiler le projet
- `npm run start` - Démarrer en mode production
- `npm run start:dev` - Démarrer en mode développement avec watch
- `npm run start:debug` - Démarrer en mode debug
- `npm run lint` - Linter le code
- `npm run format` - Formater le code avec Prettier
- `npm run test` - Exécuter les tests unitaires
- `npm run test:watch` - Tests en mode watch
- `npm run test:cov` - Tests avec couverture de code

## Gestion des paiements

Le système permet de gérer les paiements des factures publiées :

- **Enregistrement** : Création de paiements avec date, montant, moyen de paiement et référence
- **Calcul automatique** : Calcul en temps réel du montant restant à payer
- **Statut automatique** : Mise à jour automatique du statut de paiement de la facture :
  - `non_paye` : Aucun paiement enregistré
  - `partiellement_paye` : Paiements partiels enregistrés
  - `paye` : Facture entièrement payée (avec date de paiement)
- **Validation** : Empêche les paiements supérieurs au montant restant
- **Suppression** : Possibilité de supprimer un paiement avec recalcul automatique du statut

### Moyens de paiement supportés

- Chèque
- Virement bancaire
- Carte bancaire
- Autre

### Endpoints API

- `POST /paiements` - Créer un paiement
- `GET /paiements/info/:factureId` - Obtenir les informations de paiement (total payé, restant, statut)
- `GET /paiements/facture/:factureId` - Liste des paiements d'une facture
- `DELETE /paiements/:id` - Supprimer un paiement
- `PATCH /paiements/facture/:factureId/status` - Mettre à jour manuellement le statut

## Factur-X

Le système génère automatiquement des factures conformes au standard Factur-X :

- **PDF/A-3** : Format PDF archivable avec métadonnées XMP
- **XML EN 16931** : Métadonnées structurées intégrées en pièce jointe
- **Service Python** : Microservice dédié pour l'intégration XML dans PDF

Le service Factur-X doit être démarré séparément (voir `facturx-service/README.md`).

## Sécurité

- Authentification JWT avec refresh tokens
- Validation des entrées avec class-validator
- Protection CORS configurée
- Hash SHA-256 pour les fichiers PDF
- Variables d'environnement pour les secrets

## Support

Pour toute question ou problème, consultez la documentation Swagger à `/docs` ou contactez l'équipe de développement.

## Auteurs

- KUICHEU BEROL
- NDEGUE JUAN
- KENNE HONORE

## Licence

Ce projet est privé et propriétaire.
