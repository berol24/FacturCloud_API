# Guide Complet Factur-X - MyInvoice

## ⚠️ Clarification importante

**La validation sur fnfe-mpe.org n'est PAS obligatoire !**

- ✅ **Obligatoire** : Générer un PDF Factur-X conforme lors de la publication
- ❌ **Optionnel** : Valider chaque PDF avec le validateur en ligne

Le validateur est un **outil de développement et de test** pour :
- Vérifier que votre implémentation est correcte
- Déboguer en cas de problème
- S'assurer de la conformité lors des tests

**En production**, une fois que votre implémentation est validée et fonctionne, vous n'avez **pas besoin** de valider chaque facture individuellement.

## 📋 Table des matières

1. [Qu'est-ce que Factur-X ?](#quest-ce-que-factur-x)
2. [Pourquoi Factur-X est obligatoire ?](#pourquoi-factur-x-est-obligatoire)
3. [Comment fonctionne Factur-X dans MyInvoice ?](#comment-fonctionne-factur-x-dans-myinvoice)
4. [Cycle de vie des factures](#cycle-de-vie-des-factures)
5. [Comment obtenir un PDF Factur-X ?](#comment-obtenir-un-pdf-factur-x)
6. [Comment valider un fichier Factur-X ?](#comment-valider-un-fichier-factur-x)
7. [Structure technique du XML](#structure-technique-du-xml)
8. [FAQ](#faq)

---

## Qu'est-ce que Factur-X ?

**Factur-X** est un format de facture électronique standardisé qui combine :
- **Un fichier PDF** : La facture visuelle lisible par l'humain
- **Un fichier XML** : Les métadonnées structurées lisibles par les machines

C'est un format **mixte** conforme à la norme européenne **EN 16931** pour la facturation électronique.

### Avantages de Factur-X

1. **Interopérabilité** : Les autorités publiques et les entreprises peuvent traiter automatiquement les factures
2. **Conformité légale** : Respect des exigences de déclaration et de suivi (obligatoire à partir de septembre 2026)
3. **Efficacité** : Traitement automatique sans ressaisie manuelle
4. **Standard européen** : Compatible avec les systèmes de facturation européens

---

## Pourquoi Factur-X est obligatoire ?

### Réglementation française

À partir de **septembre 2026**, toutes les factures émises en France devront :
- Être au format électronique standardisé (Factur-X, UBL, ou CII)
- Contenir des métadonnées structurées pour le traitement automatique
- Permettre la transmission automatique aux autorités publiques

### Mission des autorités publiques

Les autorités publiques ont besoin de :
- **Déclarer** les factures pour le suivi fiscal
- **Suivre** les paiements pour la lutte contre la fraude
- **Auditer** les transactions pour la conformité légale

Factur-X permet cette automatisation.

---

## Comment fonctionne Factur-X dans MyInvoice ?

### 1. Génération automatique

Quand vous **publiez** une facture dans MyInvoice :

1. ✅ La facture passe de l'état `brouillon` → `finalise` → `publie`
2. ✅ Un numéro de facture unique est généré (ex: `FAC-2025-001`)
3. ✅ La date d'émission est définie
4. ✅ **Le PDF Factur-X est généré automatiquement** avec :
   - Le PDF visuel de la facture
   - Le XML structuré intégré dans le PDF

### 2. Contenu du PDF Factur-X

Le PDF généré contient :

#### A. **Partie visuelle (PDF)**
- En-tête avec numéro de facture
- Informations client et destinataire
- Lignes de facture (articles, quantités, prix, TVA)
- Totaux (HT, TVA, TTC)
- Date d'émission et moyen de paiement

#### B. **Partie structurée (XML intégré)**
- Métadonnées de la facture (numéro, date, type)
- Informations vendeur (nom, SIRET, adresse, email)
- Informations acheteur (nom, SIRET, adresse)
- Lignes de facture détaillées (description, quantité, prix unitaire, TVA, totaux)
- Totaux globaux (HT, TVA, TTC, montant dû)

### 3. Profil utilisé

MyInvoice utilise le **profil BASIC** de Factur-X, qui contient :
- Les informations minimales requises par la norme EN 16931
- Compatible avec tous les systèmes de facturation électronique
- Suffisant pour la conformité légale française

---

## Cycle de vie des factures

### Phase 1 : Brouillon (`brouillon`)

- ✅ La facture peut être **modifiée librement**
- ✅ Aucun numéro de facture n'est attribué
- ✅ La date d'émission n'est pas définie
- ✅ Le PDF n'est pas encore généré

**Actions possibles :**
- Modifier les informations client
- Ajouter/supprimer des articles
- Modifier les quantités et prix
- Changer le moyen de paiement

### Phase 2 : Finalisation (`finalise`)

- ✅ La facture est **préparée pour publication**
- ✅ Aucun numéro de facture n'est encore attribué
- ✅ La facture peut encore être modifiée (retour en brouillon)

**Actions possibles :**
- Vérifier tous les détails
- Modifier si nécessaire (retour en brouillon)
- Publier la facture

### Phase 3 : Publication (`publie`)

- ✅ **Numéro de facture unique attribué automatiquement** (ex: `FAC-2026-00001`)
- ✅ **Format légal français** : `FAC-AAAA-NNNNN` (préfixe-année-numéro)
- ✅ **Date d'émission définie** (date de publication)
- ✅ **PDF Factur-X généré automatiquement**
- ❌ **La facture est FERMÉE** : plus aucune modification possible

**Règles strictes :**
- Le numéro de facture est **généré automatiquement** lors de la publication
- Le numéro est **incrémental** et **unique** par client et par année
- Le numéro ne peut **jamais être répété**
- Le numéro augmente toujours (ex: `FAC-2026-00001`, `FAC-2026-00002`, `FAC-2026-00003`)
- **Conforme à l'Article 242 nonies A de l'annexe II du CGI**
- Une fois publiée, la facture est **figée définitivement**

**Format de numérotation :**
- **Factures** : `FAC-2026-00001`, `FAC-2026-00002`, etc.
- **Avoirs** : `AVOIR-2026-00001`, `AVOIR-2026-00002`, etc.

**En cas d'erreur après publication :**
Si vous avez commis une erreur sur une facture publiée, vous devez :
1. Créer un **AVOIR** (facture avec montant négatif) pour annuler la facture erronée
2. Créer une **nouvelle facture** corrigée

**Exemple :**
```
FAC-2026-00066 : 100,00 € (erreur)
AVOIR-2026-00067 : -100,00 € (annule la facture 066)
FAC-2026-00068 : 150,00 € (remplace la facture 066)
```

### Phase 4 : Suivi du paiement (à partir de septembre 2026)

- ✅ Suivi du statut de paiement (payé, en attente, impayé)
- ✅ Indication du moyen de paiement (espèces, chèque, virement, etc.)
- ✅ Transmission automatique des rapports au gouvernement

### Conservation

- ✅ Les factures publiées doivent être **conservées 10 ans**
- ✅ MyInvoice ne permet **pas la suppression** des factures publiées
- ✅ Les brouillons peuvent être supprimés

---

## Comment voir le Factur-X ?

### 📄 Partie 1 : Voir le PDF (partie visuelle)

#### Méthode 1 : Via l'interface web (recommandé)

1. **Connectez-vous** à votre compte MyInvoice
2. **Allez dans la liste des factures**
3. **Cliquez sur une facture publiée** (état `publie`)
4. **Cliquez sur le bouton "Télécharger PDF"** ou "Voir PDF"
5. Le PDF s'ouvre dans votre navigateur ou est téléchargé
6. **Ouvrez le PDF** avec n'importe quel lecteur PDF (Adobe Reader, Chrome, Edge, etc.)

#### Méthode 2 : Via l'API REST

```bash
# Télécharger le PDF d'une facture publiée
GET /factures/{id}/pdf

# Exemple avec curl
curl -X GET "http://localhost:3000/factures/12/pdf" \
  -H "Authorization: Bearer VOTRE_TOKEN_JWT" \
  --output facture-12.pdf

# Puis ouvrez le fichier facture-12.pdf avec un lecteur PDF
```

#### Méthode 3 : Depuis le stockage serveur

Les PDF sont stockés dans : `storage/pdfs/facture-{id}-facturx.pdf`

⚠️ **Note** : L'accès direct au système de fichiers nécessite des privilèges administrateur.

---

### 📋 Partie 2 : Voir le XML (métadonnées structurées)

Le XML est **intégré dans le PDF** comme pièce jointe. Voici comment le voir :

#### Option A : Avec Adobe Acrobat Reader (gratuit)

1. **Ouvrez le PDF** avec Adobe Acrobat Reader
2. **Cliquez sur l'icône des pièces jointes** (📎) dans la barre latérale gauche
   - Ou allez dans : `Outils` → `Pièces jointes` → `Afficher les pièces jointes`
3. **Vous verrez le fichier** `facture-{id}.xml`
4. **Double-cliquez** sur le fichier XML pour l'extraire
5. **Ouvrez le fichier XML** avec un éditeur de texte (Notepad++, VS Code, etc.)

#### Option B : Avec PDF-XChange Editor (gratuit)

1. **Ouvrez le PDF** avec PDF-XChange Editor
2. **Cliquez sur l'onglet "Commentaires"** ou "Attachments"
3. **Trouvez le fichier XML** dans la liste des pièces jointes
4. **Clic droit** → `Enregistrer sous` pour extraire le XML
5. **Ouvrez le fichier XML** avec un éditeur de texte

#### Option C : Avec un navigateur web (Chrome, Edge, Firefox)

1. **Ouvrez le PDF** dans votre navigateur (glissez-déposez le fichier)
2. **Cherchez l'icône des pièces jointes** (si disponible)
3. **Téléchargez le fichier XML**
4. **Ouvrez le fichier XML** avec un éditeur de texte

#### Option D : Extraction avec un outil en ligne de commande

Si vous avez `pdftk` installé :

```bash
# Extraire toutes les pièces jointes du PDF
pdftk facture-12-facturx.pdf unpack_files output ./

# Le fichier XML sera extrait dans le dossier courant
```

#### Option E : Via un script Node.js (pour développeurs)

```javascript
const fs = require('fs');
const { PDFDocument } = require('pdf-lib');

async function extractXML(pdfPath) {
  const pdfBytes = fs.readFileSync(pdfPath);
  const pdfDoc = await PDFDocument.load(pdfBytes);
  
  // Lister toutes les pièces jointes
  const attachments = pdfDoc.getAttachments();
  
  for (const [filename, attachment] of attachments.entries()) {
    if (filename.endsWith('.xml')) {
      const xmlBytes = await attachment.data;
      fs.writeFileSync(filename, xmlBytes);
      console.log(`XML extrait : ${filename}`);
    }
  }
}

// Utilisation
extractXML('facture-12-facturx.pdf');
```

---

### 🔍 Visualiser le contenu du XML

Une fois le XML extrait, vous pouvez le visualiser de plusieurs façons :

#### 1. **Éditeur de texte simple** (Notepad, TextEdit)
- Ouvrez le fichier `.xml` avec n'importe quel éditeur de texte
- Vous verrez le XML brut (format texte)

#### 2. **Éditeur de code** (recommandé)
- **VS Code** : Coloration syntaxique automatique
- **Notepad++** : Coloration XML
- **Sublime Text** : Formatage automatique

#### 3. **Navigateur web**
- Glissez-déposez le fichier XML dans Chrome/Edge/Firefox
- Le navigateur affichera le XML avec coloration syntaxique

#### 4. **Outils en ligne**
- **XML Viewer** : https://codebeautify.org/xmlviewer
- **XML Formatter** : https://www.freeformatter.com/xml-formatter.html

---

### 📊 Résumé : Comment voir le Factur-X complet

| Élément | Comment le voir |
|---------|----------------|
| **PDF visuel** | Ouvrez le PDF avec n'importe quel lecteur PDF |
| **XML intégré** | Ouvrez le PDF avec Adobe Reader → Pièces jointes → Extraire le XML |
| **Contenu XML** | Ouvrez le fichier XML extrait avec un éditeur de texte ou navigateur |

---

### ✅ Vérification rapide

Pour vérifier que votre PDF contient bien le XML Factur-X :

1. **Ouvrez le PDF** avec Adobe Acrobat Reader
2. **Vérifiez les pièces jointes** (icône 📎)
3. **Vous devriez voir** : `facture-{id}.xml`
4. ✅ **Si présent** : Votre PDF est bien un Factur-X !
5. ❌ **Si absent** : Le PDF n'est pas un Factur-X (problème de génération)

---

## Comment valider un fichier Factur-X ? (Optionnel)

⚠️ **IMPORTANT** : La validation n'est **PAS obligatoire** pour utiliser Factur-X. C'est un **outil de vérification optionnel** pour s'assurer que votre PDF est conforme au standard.

**Quand utiliser la validation ?**
- ✅ Pour tester votre implémentation lors du développement
- ✅ Pour vérifier la conformité après des modifications
- ✅ Pour déboguer en cas de problème avec un logiciel comptable
- ❌ **PAS nécessaire** pour chaque facture en production

### Option 1 : Validateur officiel FNFE-MPE (recommandé pour les tests)

1. **Allez sur le site officiel** : https://www.fnfe-mpe.org/
2. **Accédez au validateur Factur-X**
3. **Uploadez votre PDF** généré par MyInvoice
4. **Vérifiez les résultats** :
   - ✅ Conformité au standard EN 16931
   - ✅ Structure XML valide
   - ✅ Métadonnées complètes
   - ⚠️ Avertissements éventuels

**Note** : Ce validateur est fourni par l'organisme officiel Factur-X pour aider les développeurs et entreprises à vérifier la conformité de leurs fichiers.

### Option 2 : Extraction manuelle du XML

Pour vérifier manuellement le XML :

1. **Ouvrez le PDF** avec un lecteur PDF (Adobe Acrobat, PDF-XChange, etc.)
2. **Accédez aux pièces jointes** (Attachments)
3. **Extrayez le fichier XML** (`facture-{id}.xml`)
4. **Validez le XML** avec un validateur XML standard

### Option 3 : Outils en ligne

- **Factur-X Validator** : https://www.fnfe-mpe.org/validator
- **XML Validator** : https://www.xmlvalidation.com/
- **PDF/A Validator** : Pour vérifier la conformité PDF

### Ce que le validateur vérifie

✅ **Structure XML** : Syntaxe XML valide
✅ **Schéma EN 16931** : Conformité au standard européen
✅ **Métadonnées complètes** : Toutes les informations requises présentes
✅ **Cohérence des données** : Totaux cohérents entre XML et PDF
✅ **Encodage UTF-8** : Caractères correctement encodés

---

## Structure technique du XML

### Namespaces utilisés

```xml
xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100"
xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100"
xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100"
```

### Structure principale

```xml
<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice>
  <!-- 1. Contexte du document -->
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter>
      <ram:ID>urn:cen.eu:en16931:2017#compliant#urn:factur-x.eu:1p0:basic</ram:ID>
    </ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  
  <!-- 2. Informations de la facture -->
  <rsm:ExchangedDocument>
    <ram:ID>FAC-2025-001</ram:ID>
    <ram:TypeCode>380</ram:TypeCode> <!-- 380 = Facture -->
    <ram:IssueDateTime>
      <udt:DateTimeString format="102">2025-01-15</udt:DateTimeString>
    </ram:IssueDateTime>
  </rsm:ExchangedDocument>
  
  <!-- 3. Transaction commerciale -->
  <rsm:SupplyChainTradeTransaction>
    <!-- 3.1. Lignes de facture -->
    <ram:IncludedSupplyChainTradeLineItem>
      <ram:AssociatedDocumentLineDocument>
        <ram:LineID>1</ram:LineID>
      </ram:AssociatedDocumentLineDocument>
      <ram:SpecifiedTradeProduct>
        <ram:Name>Description de l'article</ram:Name>
      </ram:SpecifiedTradeProduct>
      <ram:SpecifiedLineTradeAgreement>
        <ram:GrossPriceProductTradePrice>
          <ram:ChargeAmount currencyID="EUR">100.00</ram:ChargeAmount>
        </ram:GrossPriceProductTradePrice>
      </ram:SpecifiedLineTradeAgreement>
      <ram:SpecifiedLineTradeDelivery>
        <ram:BilledQuantity unitCode="C62">1.000</ram:BilledQuantity>
      </ram:SpecifiedLineTradeDelivery>
      <ram:SpecifiedLineTradeSettlement>
        <ram:SpecifiedTradeTax>
          <ram:TypeCode>VAT</ram:TypeCode>
          <ram:CategoryCode>S</ram:CategoryCode>
          <ram:RateApplicablePercent>20.00</ram:RateApplicablePercent>
        </ram:SpecifiedTradeTax>
        <ram:SpecifiedTradeSettlementLineMonetarySummation>
          <ram:LineTotalAmount currencyID="EUR">100.00</ram:LineTotalAmount>
        </ram:SpecifiedTradeSettlementLineMonetarySummation>
      </ram:SpecifiedLineTradeSettlement>
    </ram:IncludedSupplyChainTradeLineItem>
    
    <!-- 3.2. Informations vendeur/acheteur -->
    <ram:ApplicableHeaderTradeAgreement>
      <ram:SellerTradeParty>
        <ram:Name>Nom du vendeur</ram:Name>
        <ram:SpecifiedTaxRegistration>
          <ram:ID schemeID="0002">12345678901234</ram:ID> <!-- SIRET -->
        </ram:SpecifiedTaxRegistration>
        <ram:PostalTradeAddress>
          <ram:LineOne>Adresse ligne 1</ram:LineOne>
          <ram:PostcodeCode>75001</ram:PostcodeCode>
          <ram:CityName>Paris</ram:CityName>
        </ram:PostalTradeAddress>
        <ram:DefinedTradeContact>
          <ram:EmailAddressURIID>contact@example.com</ram:EmailAddressURIID>
        </ram:DefinedTradeContact>
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>
        <!-- Même structure pour l'acheteur -->
      </ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    
    <!-- 3.3. Totaux -->
    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount currencyID="EUR">100.00</ram:LineTotalAmount>
        <ram:TaxBasisTotalAmount currencyID="EUR">100.00</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="EUR">20.00</ram:TaxTotalAmount>
        <ram:GrandTotalAmount currencyID="EUR">120.00</ram:GrandTotalAmount>
        <ram:TotalPrepaidAmount currencyID="EUR">0.00</ram:TotalPrepaidAmount>
        <ram:DuePayableAmount currencyID="EUR">120.00</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>
```

### Codes importants

- **TypeCode 380** : Facture standard
- **TypeCode 381** : Avoir (crédit)
- **schemeID "0002"** : SIRET français
- **unitCode "C62"** : Unité (pièce)
- **CategoryCode "S"** : TVA standard

---

## FAQ

### Q1 : Mon PDF est-il conforme Factur-X ?

**R :** Oui, si :
- ✅ La facture est **publiée** (état `publie`)
- ✅ Le PDF contient le XML intégré
- ✅ Le format respecte le standard EN 16931 (votre implémentation le fait automatiquement)

**Note** : Vous n'avez pas besoin de valider chaque PDF avec le validateur officiel. La validation est optionnelle et sert principalement à tester votre implémentation.

### Q2 : Puis-je modifier une facture publiée ?

**R :** ❌ **Non, jamais !** Une facture publiée est figée définitivement. En cas d'erreur, créez un avoir puis une nouvelle facture.

### Q3 : Comment extraire le XML du PDF ?

**R :** 
1. Ouvrez le PDF avec Adobe Acrobat ou PDF-XChange
2. Allez dans "Pièces jointes" ou "Attachments"
3. Extrayez le fichier `facture-{id}.xml`

### Q4 : Le PDF fonctionne-t-il avec tous les logiciels comptables ?

**R :** Oui, si le logiciel est compatible Factur-X (la plupart le sont maintenant). Le XML est automatiquement extrait et traité.

### Q5 : Que faire si le validateur signale des erreurs ?

**R :** 
1. Vérifiez que toutes les informations sont complètes (SIRET, adresses, etc.)
2. Contactez le support technique avec le message d'erreur
3. Vérifiez que la facture est bien publiée

**Note** : Si le validateur signale des erreurs, cela signifie que votre implémentation doit être corrigée. Cependant, une fois que votre implémentation est correcte et testée, vous n'avez plus besoin de valider chaque facture.

### Q6 : Puis-je générer un PDF Factur-X pour une facture en brouillon ?

**R :** ❌ **Non.** Le PDF Factur-X n'est généré qu'à la **publication** de la facture, car :
- Le numéro de facture doit être défini
- La date d'émission doit être fixée
- La facture doit être figée

### Q7 : Combien de temps les PDF sont-ils conservés ?

**R :** Les PDF sont conservés **10 ans** conformément à la réglementation française. Ils ne peuvent pas être supprimés.

### Q8 : Le PDF Factur-X est-il compatible avec la facturation B2G (Business-to-Government) ?

**R :** Oui, le profil BASIC de Factur-X est compatible avec la facturation B2G en France.

---

## Ressources officielles

- **Site officiel Factur-X** : https://www.fnfe-mpe.org/
- **Validateur en ligne** : https://www.fnfe-mpe.org/validator
- **Documentation EN 16931** : Norme européenne pour la facturation électronique
- **Guide FNFE-MPE** : Documentation complète sur Factur-X

---

## Support technique

Si vous rencontrez des problèmes avec la génération ou la validation de vos PDF Factur-X :

1. Vérifiez que la facture est bien **publiée**
2. Vérifiez que toutes les informations sont **complètes** (SIRET, adresses, etc.)
3. Testez le PDF avec le **validateur officiel**
4. Contactez le support avec :
   - Le numéro de facture
   - Le message d'erreur du validateur
   - Une copie du PDF si possible

---

**Dernière mise à jour** : Décembre 2025
**Version** : 1.0
**Conformité** : EN 16931 - Profil BASIC Factur-X

