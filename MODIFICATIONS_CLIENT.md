# ✅ Modifications apportées à la table Client

## 📋 Résumé

J'ai analysé votre structure de base de données et enrichi la table `Client` avec toutes les informations importantes d'une entreprise, en m'inspirant de la table `Compte`.

## ✅ Ce qui a été fait

### 1. Modification de l'entité `Client.ts`

J'ai ajouté **13 nouveaux champs** à la table Client :

#### Informations légales et administratives
- ✅ `siret` (14 caractères) - Identifiant unique de l'entreprise
- ✅ `raison_sociale` - Nom officiel de l'entreprise
- ✅ `numero_tva` - TVA Intracommunautaire (pour les entreprises européennes)
- ✅ `forme_juridique` - SARL, SAS, SA, EURL, etc.

#### Informations de contact
- ✅ `telephone` - Numéro de téléphone principal
- ✅ `site_web` - URL du site web

#### Adresse complète
- ✅ `adresse_ligne1` - Rue, numéro
- ✅ `adresse_ligne2` - Complément d'adresse
- ✅ `code_postal`
- ✅ `ville`
- ✅ `pays` (par défaut: "France")

#### Informations complémentaires
- ✅ `commentaire` - Notes diverses

**Tous ces champs sont optionnels (nullable)** pour garantir la compatibilité avec les données existantes.

## 🔄 Comparaison avec la table Compte

| Champ | Client (NOUVEAU) | Compte (EXISTANT) |
|-------|------------------|-------------------|
| SIRET | ✅ `siret` | ✅ `siret` |
| Raison sociale | ✅ `raison_sociale` | ✅ `raison_sociale` |
| Adresse | ✅ `adresse_ligne1`, `adresse_ligne2` | ✅ `adresse_ligne1`, `adresse_ligne2` |
| Code postal | ✅ `code_postal` | ✅ `code_postal` |
| Ville | ✅ `ville` | ✅ `ville` |
| Pays | ✅ `pays` | ✅ `pays` |
| Commentaire | ✅ `commentaire` | ✅ `commentaire` |
| **BONUS Client** | ✅ `numero_tva` | ❌ |
| **BONUS Client** | ✅ `forme_juridique` | ❌ |
| **BONUS Client** | ✅ `telephone` | ❌ |
| **BONUS Client** | ✅ `site_web` | ❌ |

## ⚠️ Ce qu'il reste à faire

### 1. Créer une migration TypeORM

Vous devez créer une migration pour ajouter ces colonnes à la base de données :

```bash
npm run typeorm migration:generate -- -n AddClientCompanyFields
```

Ou créer manuellement une migration dans `src/migrations/` :

```typescript
import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddClientCompanyFields1234567890 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumns('Client', [
      new TableColumn({ name: 'siret', type: 'varchar', length: '14', isNullable: true }),
      new TableColumn({ name: 'raison_sociale', type: 'varchar', length: '255', isNullable: true }),
      new TableColumn({ name: 'numero_tva', type: 'varchar', length: '50', isNullable: true }),
      new TableColumn({ name: 'forme_juridique', type: 'varchar', length: '50', isNullable: true }),
      new TableColumn({ name: 'telephone', type: 'varchar', length: '50', isNullable: true }),
      new TableColumn({ name: 'site_web', type: 'varchar', length: '255', isNullable: true }),
      new TableColumn({ name: 'adresse_ligne1', type: 'varchar', length: '255', isNullable: true }),
      new TableColumn({ name: 'adresse_ligne2', type: 'varchar', length: '255', isNullable: true }),
      new TableColumn({ name: 'code_postal', type: 'varchar', length: '20', isNullable: true }),
      new TableColumn({ name: 'ville', type: 'varchar', length: '100', isNullable: true }),
      new TableColumn({ name: 'pays', type: 'varchar', length: '100', isNullable: true, default: "'France'" }),
      new TableColumn({ name: 'commentaire', type: 'text', isNullable: true }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumns('Client', [
      'siret', 'raison_sociale', 'numero_tva', 'forme_juridique',
      'telephone', 'site_web', 'adresse_ligne1', 'adresse_ligne2',
      'code_postal', 'ville', 'pays', 'commentaire'
    ]);
  }
}
```

### 2. Créer/Mettre à jour les DTOs

Créer ou mettre à jour `src/dto/create-client.dto.ts` et `src/dto/update-client.dto.ts` :

```typescript
// create-client.dto.ts
import { IsString, IsEmail, IsOptional, IsBoolean } from 'class-validator';

export class CreateClientDto {
  @IsString()
  nom: string;

  @IsEmail()
  email: string;

  @IsBoolean()
  @IsOptional()
  editeur_facture?: boolean;

  // Nouveaux champs
  @IsString()
  @IsOptional()
  siret?: string;

  @IsString()
  @IsOptional()
  raison_sociale?: string;

  @IsString()
  @IsOptional()
  numero_tva?: string;

  @IsString()
  @IsOptional()
  forme_juridique?: string;

  @IsString()
  @IsOptional()
  telephone?: string;

  @IsString()
  @IsOptional()
  site_web?: string;

  @IsString()
  @IsOptional()
  adresse_ligne1?: string;

  @IsString()
  @IsOptional()
  adresse_ligne2?: string;

  @IsString()
  @IsOptional()
  code_postal?: string;

  @IsString()
  @IsOptional()
  ville?: string;

  @IsString()
  @IsOptional()
  pays?: string;

  @IsString()
  @IsOptional()
  commentaire?: string;
}
```

### 3. Mettre à jour les services (si nécessaire)

Vérifier si vous avez un service Client qui doit être mis à jour pour gérer ces nouveaux champs.

### 4. Mettre à jour le frontend

Adapter les formulaires de création/modification de Client pour inclure ces nouveaux champs.

## ✅ Faisabilité

**OUI, c'est tout à fait faisable !** ✅

- ✅ L'entité a été modifiée avec succès
- ✅ Tous les champs sont optionnels (pas de breaking changes)
- ✅ Compatible avec l'existant
- ✅ TypeORM supporte ces modifications
- ⚠️ Il faut juste créer la migration et mettre à jour les DTOs/services/frontend

## 🎯 Avantages

1. **Un Client = Une entreprise complète** : Toutes les informations sont directement dans Client
2. **Plus simple à utiliser** : Pas besoin de joindre Compte pour avoir les infos d'entreprise
3. **Flexibilité** : La relation avec Compte reste disponible pour les cas multi-établissements
4. **Compatibilité** : Les données existantes ne seront pas affectées (champs optionnels)

## 📝 Notes importantes

- Les champs sont **tous optionnels** pour garantir la compatibilité
- La relation Client ↔ Compte **reste intacte**
- Vous pouvez utiliser Client directement OU passer par Compte selon vos besoins
- La migration est nécessaire pour que les changements soient appliqués à la base de données


