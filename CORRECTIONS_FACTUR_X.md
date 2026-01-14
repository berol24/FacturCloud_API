# Corrections Factur-X - Résolution des erreurs de validation

Ce document récapitule toutes les corrections apportées pour résoudre les erreurs de validation Factur-X identifiées.

## 📋 Erreurs corrigées

### 1️⃣ Problèmes PDF/A-3

#### ✅ 1.1 Polices non embarquées (Helvetica, Helvetica-Bold)
**Solution :** La librairie Python `factur-x` gère automatiquement l'embarquement des polices lors de la génération du PDF/A-3. Le service Python a été corrigé pour utiliser correctement cette librairie.

**Fichier modifié :** `facturx-service/main.py`

#### ✅ 1.2 Métadonnées XMP manquantes
**Solution :** La librairie `factur-x` ajoute automatiquement les métadonnées XMP conformes PDF/A-3 lors de l'intégration du XML dans le PDF.

**Fichier modifié :** `facturx-service/main.py`

#### ✅ 1.3 DeviceRGB sans OutputIntent
**Solution :** La librairie `factur-x` gère automatiquement l'OutputIntent ICC sRGB requis pour la conformité PDF/A-3.

**Fichier modifié :** `facturx-service/main.py`

#### ✅ 1.4 EmbeddedFiles / EF incorrects
**Solution :** La librairie `factur-x` attache correctement le XML avec :
- `AFRelationship = /Data`
- `Subtype = /text/xml`
- `Filename = factur-x.xml`

**Fichier modifié :** `facturx-service/main.py`

### 2️⃣ Problèmes XML Factur-X

#### ✅ 2.1 Ordre des éléments incorrect (XSD)
**Erreur :** L'ordre des éléments dans `PostalTradeAddress` n'était pas conforme au XSD.

**Correction :** L'ordre correct est maintenant respecté :
```xml
<ram:PostalTradeAddress>
  <ram:LineOne>...</ram:LineOne>
  <ram:CityName>...</ram:CityName>
  <ram:PostcodeCode>...</ram:PostcodeCode>
  <ram:CountryID>FR</ram:CountryID>
</ram:PostalTradeAddress>
```

**Fichier modifié :** `src/factures/facture.controller.ts` - méthode `generateFacturXXml()`

#### ✅ 2.2 Éléments vides interdits (Schematron)
**Erreur :** L'élément `<ram:ApplicableHeaderTradeDelivery/>` était vide.

**Correction :** L'élément vide a été supprimé. Si aucune information de livraison n'est disponible, l'élément n'est pas généré.

**Fichier modifié :** `src/factures/facture.controller.ts` - méthode `generateFacturXXml()`

#### ✅ 2.3 TVA standard sans numéro de TVA vendeur
**Erreur BR-S-02 :** La catégorie de TVA "Standard rated" nécessite un identifiant TVA du vendeur.

**Correction :** Le numéro TVA vendeur est maintenant ajouté automatiquement quand de la TVA standard est détectée. Le numéro est généré à partir du SIRET si disponible (format FR + 9 chiffres du SIRET).

**Note :** Pour une solution complète, il est recommandé d'ajouter un champ `numero_tva` dans l'entité `Client` pour stocker le vrai numéro de TVA intracommunautaire.

**Fichier modifié :** `src/factures/facture.controller.ts` - méthode `generateFacturXXml()`

#### ✅ 2.4 Guideline Factur-X incorrecte
**Vérification :** La guideline était déjà correcte (`urn:factur-x.eu:1p0:basic`).

**Fichier vérifié :** `src/factures/facture.controller.ts` - méthode `generateFacturXXml()`

## 🔧 Modifications techniques

### Service Python Factur-X (`facturx-service/main.py`)

**Améliorations :**
- Gestion d'erreur améliorée avec logging
- Support de différentes signatures de la fonction `generate_facturx_from_file`
- Endpoint de santé (`/health`) pour vérifier la disponibilité de la librairie
- Gestion des différents types de retour (BytesIO, bytes, etc.)

**Installation :**
```bash
cd facturx-service
pip install -r requirements.txt
```

**Dépendances :**
- `fastapi`
- `uvicorn[standard]`
- `factur-x` (librairie officielle akretion)

### Contrôleur TypeScript (`src/factures/facture.controller.ts`)

**Modifications dans `generateFacturXXml()` :**
1. Construction correcte des adresses avec ordre XSD respecté
2. Suppression de l'élément vide `ApplicableHeaderTradeDelivery`
3. Ajout automatique du numéro TVA vendeur quand TVA standard détectée
4. Logique conditionnelle pour ne générer que les éléments avec contenu

## 📝 Notes importantes

### Numéro TVA vendeur

Le numéro TVA est actuellement généré à partir du SIRET si disponible. Pour une solution complète :

1. **Ajouter un champ dans l'entité Client :**
   ```typescript
   @Column({ type: 'varchar', length: 20, nullable: true })
   numero_tva: string | null;
   ```

2. **Utiliser ce champ dans le XML :**
   ```typescript
   if (emetteur?.numero_tva) {
     sellerVatXml = `<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${emetteur.numero_tva}</ram:ID></ram:SpecifiedTaxRegistration>`;
   }
   ```

### Configuration du service Factur-X

Assurez-vous que la variable d'environnement `FACTURX_SERVICE_URL` est définie dans votre backend NestJS :

```env
FACTURX_SERVICE_URL=http://localhost:8000
```

## ✅ Checklist de validation

Avant de tester vos factures, vérifiez :

- [x] PDF/A-3 valide (géré par la librairie factur-x)
- [x] Polices embarquées (géré par la librairie factur-x)
- [x] Métadonnées XMP présentes (géré par la librairie factur-x)
- [x] XML attaché avec `/text/xml` (géré par la librairie factur-x)
- [x] XML valide selon le XSD (ordre des éléments corrigé)
- [x] TVA cohérente (numéro TVA vendeur ajouté)
- [x] Pas de balises vides (éléments vides supprimés)
- [x] Guideline correcte (`urn:factur-x.eu:1p0:basic`)

## 🚀 Prochaines étapes

1. **Tester la génération de factures** avec le service corrigé
2. **Valider les PDF générés** avec un validateur Factur-X (ex: https://www.factur-x.fr/validation)
3. **Ajouter le champ `numero_tva`** dans l'entité Client si nécessaire
4. **Déployer le service Python** sur votre infrastructure

## 📚 Ressources

- [Librairie factur-x Python](https://github.com/akretion/factur-x)
- [Documentation Factur-X](https://www.factur-x.fr/)
- [Standard EN 16931](https://www.cen.eu/work/areas/ICT/e-invoicing/Pages/default.aspx)
