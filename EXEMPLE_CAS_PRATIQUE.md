# Exemple de Cas Pratique - Gestion de Facture avec Mode de Paiement

## Scénario : Facturation d'une prestation de développement web

### Contexte
**Entreprise émettrice** : TechDev Solutions (SIRET: 12345678901234)
- IBAN: FR7630006000011234567890189
- BIC: CRLYFRPP
- Adresse: 15 Rue de la Tech, 75001 Paris

**Client destinataire** : Startup Innovante SARL (SIRET: 98765432109876)
- Adresse: 42 Avenue de l'Innovation, 69001 Lyon

**Prestation** : Développement d'une application web
- 40 heures de développement à 80€/heure
- TVA: 20%

---

## Étape 1 : Création de la facture dans l'application

### 1.1 Connexion à l'application
```
URL: https://app.groupe10.glassworks-playground.fr
Email: contact@techdev-solutions.fr
Mot de passe: [mot de passe]
```

### 1.2 Accès au wizard de création
- Cliquer sur "Créer une facture"
- L'application affiche le wizard en 3 étapes

---

## Étape 2 : Saisie des informations client

### 2.1 Informations du client (Émetteur)
Dans l'étape "Client", remplir :

**Informations de base :**
- Nom/Raison sociale: `TechDev Solutions`
- SIRET: `12345678901234` (prérempli automatiquement via l'API gouvernementale)
- Adresse ligne 1: `15 Rue de la Tech`
- Code postal: `75001`
- Ville: `Paris`
- Pays: `France`
- Email: `contact@techdev-solutions.fr`

**Coordonnées bancaires :**
- IBAN: `FR7630006000011234567890189`
- BIC: `CRLYFRPP`

### 2.2 Informations du destinataire
- Destinataire de la facture: `Startup Innovante SARL`
- SIRET: `98765432109876`
- Adresse: `42 Avenue de l'Innovation, 69001 Lyon`

### 2.3 Validation de l'étape
- Cliquer sur "Suivant" pour passer à l'étape Produits

---

## Étape 3 : Ajout des articles/prestations

### 3.1 Ajout d'un article
Dans l'étape "Produits", ajouter :

**Article 1 :**
- Description: `Développement application web - Frontend Angular`
- Quantité: `20`
- Unité: `heure`
- Prix unitaire HT: `80.00 €`
- TVA: `20%`

**Article 2 :**
- Description: `Développement application web - Backend NestJS`
- Quantité: `20`
- Unité: `heure`
- Prix unitaire HT: `80.00 €`
- TVA: `20%`

### 3.2 Calcul automatique
L'application calcule automatiquement :
- Sous-total HT: `3 200,00 €` (40 heures × 80€)
- TVA (20%): `640,00 €`
- **Total TTC: `3 840,00 €`**

### 3.3 Validation de l'étape
- Cliquer sur "Suivant" pour passer à l'étape Validation

---

## Étape 4 : Validation et sélection du mode de paiement

### 4.1 Vérification des informations
Dans l'étape "Validation", vérifier :

**Informations du compte :**
- Destinataire: Startup Innovante SARL
- SIRET: 98765432109876
- Adresse: 42 Avenue de l'Innovation, 69001 Lyon

**Totaux :**
- Sous-total HT: 3 200,00 €
- TVA (20%): 640,00 €
- **Total TTC: 3 840,00 €**

### 4.2 Sélection du mode de paiement
Dans la section "Mode de paiement" :

1. Cliquer sur le dropdown "Sélectionnez le mode de paiement"
2. Choisir : **"Virement bancaire"**
3. L'application affiche : "Mode sélectionné : Virement bancaire"

### 4.3 Envoi de la facture
- Cliquer sur "✓ Envoyer la facture"
- L'application affiche : "Facture créée avec succès !"
- La facture est sauvegardée en base de données avec le statut "brouillon"

---

## Étape 5 : Publication de la facture

### 5.1 Accès à la liste des factures
- Aller dans "Mes factures"
- Trouver la facture créée (numéro: FAC-2026-00001)

### 5.2 Publication
- Cliquer sur "Publier"
- La facture passe au statut "publié"
- Un numéro de facture unique est généré : `FAC-2026-00001`
- La date de publication est enregistrée

---

## Étape 6 : Téléchargement du PDF

### 6.1 Génération du PDF
- Cliquer sur "Télécharger PDF"
- Le système génère un PDF au format A4 professionnel

### 6.2 Contenu du PDF généré

**En-tête :**
- **ÉMETTEUR** (gauche) :
  - TechDev Solutions
  - SIRET: 12345678901234
  - 15 Rue de la Tech, 75001 Paris, France
  - contact@techdev-solutions.fr

- **FACTURE** (droite) :
  - FACTURE N°: FAC-2026-00001
  - DATE: 15/01/2026
  - ÉCHÉANCE: À RÉCEPTION

- **DESTINATAIRE** (droite, sous les infos facture) :
  - DESTINATAIRE
  - STARTUP INNOVANTE SARL
  - 42 Avenue de l'Innovation, 69001 Lyon, France
  - SIRET: 98765432109876

**Tableau des articles :**
| DESCRIPTION | QUANTITÉ | PRIX UNITAIRE HT | TOTAL HT |
|-------------|----------|------------------|----------|
| Développement application web - Frontend Angular | 20 | 80,00 € | 1 600,00 € |
| Développement application web - Backend NestJS | 20 | 80,00 € | 1 600,00 € |

**Totaux :**
- TOTAL HT: 3 200,00 €
- TVA: 640,00 €
- **TOTAL TTC: 3 840,00 €**

**Section Règlement (bas de page) :**
- Par virement bancaire:
- IBAN: FR7630006000011234567890189
- BIC: CRLYFRPP

**Pied de page :**
- Badge Factur-X (PDF + XML intégré)
- Informations émetteur

### 6.3 Vérification du XML Factur-X
- Ouvrir le PDF dans Adobe Reader
- Vérifier les pièces jointes (Attachments)
- Le fichier `factur-x.xml` est présent et contient les métadonnées EN 16931

---

## Étape 7 : Envoi au client

### 7.1 Options d'envoi
- Télécharger le PDF
- L'envoyer par email au client
- Le client peut l'importer dans son système de comptabilité

### 7.2 Traitement par le client
Le client (Startup Innovante SARL) :
1. Reçoit la facture FAC-2026-00001
2. Vérifie les montants (3 840,00 € TTC)
3. Consulte le mode de paiement : Virement bancaire
4. Effectue le virement sur l'IBAN indiqué
5. Importe le XML Factur-X dans son logiciel comptable

---

## Étape 8 : Suivi du paiement

### 8.1 Mise à jour du statut
Dans l'application, mettre à jour la facture :
- Statut de paiement : "Payé"
- Date de paiement : 20/01/2026

### 8.2 Historique
- La facture apparaît dans l'historique des factures payées
- Les statistiques du tableau de bord sont mises à jour

---

## Résumé des données de l'exemple

### Facture
- **Numéro** : FAC-2026-00001
- **Date d'émission** : 15/01/2026
- **Date de publication** : 15/01/2026
- **Échéance** : À réception
- **Mode de paiement** : Virement bancaire
- **Total HT** : 3 200,00 €
- **TVA** : 640,00 €
- **Total TTC** : 3 840,00 €

### Émetteur
- **Nom** : TechDev Solutions
- **SIRET** : 12345678901234
- **IBAN** : FR7630006000011234567890189
- **BIC** : CRLYFRPP

### Destinataire
- **Nom** : Startup Innovante SARL
- **SIRET** : 98765432109876

### Articles
1. Développement Frontend Angular - 20h × 80€ = 1 600,00 € HT
2. Développement Backend NestJS - 20h × 80€ = 1 600,00 € HT

---

## Avantages de cette implémentation

1. **Conformité légale** : Facture conforme aux normes françaises
2. **Factur-X** : XML intégré pour l'import automatique
3. **Traçabilité** : Numéro unique et historique complet
4. **Flexibilité** : Plusieurs modes de paiement disponibles
5. **Professionnalisme** : PDF de qualité avec toutes les informations nécessaires
6. **Efficacité** : Génération automatique et préremplissage intelligent

---

## Cas d'usage supplémentaires

### Cas 1 : Paiement par chèque
- Mode de paiement sélectionné : "Chèque"
- Le PDF affiche : "Mode de paiement: Chèque"
- Instructions : "À l'ordre de TechDev Solutions"

### Cas 2 : Paiement par carte bancaire
- Mode de paiement sélectionné : "Carte bancaire"
- Le PDF affiche : "Mode de paiement: Carte bancaire"
- Lien de paiement en ligne peut être ajouté dans les conditions

### Cas 3 : Autre mode de paiement
- Mode de paiement sélectionné : "Autre"
- Possibilité d'ajouter des détails dans les conditions générales
- Exemple : "Paiement en cryptomonnaie (Bitcoin)"

---

## Points importants à retenir

1. Le mode de paiement est **obligatoire** pour une facture professionnelle
2. Il doit être **cohérent** avec les coordonnées bancaires affichées
3. Le PDF généré est **conforme Factur-X** (PDF/A-3 + XML)
4. Le mode de paiement est **modifiable** après création si nécessaire
5. L'historique conserve toutes les modifications
