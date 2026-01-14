# 🧪 Comment tester Factur-X dans votre application

## ✅ Vérification rapide dans l'application

### Étape 1 : Vérifier que les services sont démarrés

**Terminal 1 - Service Factur-X :**
```
INFO:     Uvicorn running on http://0.0.0.0:8000
```

**Terminal 2 - Backend NestJS :**
```
🚀 Server running on http://localhost:3000
```

### Étape 2 : Créer et publier une facture

1. **Ouvrez votre application** (frontend Angular)
2. **Connectez-vous** avec vos identifiants
3. **Créez une nouvelle facture** ou utilisez une facture existante
4. **Remplissez les informations** :
   - Client (émetteur) avec SIRET
   - Destinataire (compte)
   - Articles avec quantités et prix
   - TVA (20% par exemple)
5. **Finalisez** la facture (bouton "Finaliser")
6. **Publiez** la facture (bouton "Publier")

⚠️ **Important** : La facture doit être **publiée** pour pouvoir télécharger le PDF Factur-X.

### Étape 3 : Télécharger le PDF

1. **Cliquez sur "Télécharger PDF"** ou "Download PDF" sur la facture publiée
2. **Le PDF devrait se télécharger** automatiquement

### Étape 4 : Vérifier que Factur-X fonctionne

#### ✅ Méthode 1 : Vérifier les logs du backend

Dans le **Terminal 2** (Backend NestJS), vous devriez voir :

**✅ Si Factur-X fonctionne :**
```
[FacturX] ✅ PDF Factur-X généré via microservice
```

**❌ Si Factur-X ne fonctionne pas :**
```
[FacturX] ⚠️ FACTURX_SERVICE_URL non défini, envoi du PDF visuel sans enveloppe Factur-X
```
ou
```
[FacturX] ⚠️ Erreur lors de l'appel au microservice Factur-X...
```

#### ✅ Méthode 2 : Vérifier les logs du service Factur-X

Dans le **Terminal 1** (Service Factur-X), vous devriez voir :

**✅ Si tout fonctionne :**
```
INFO:     127.0.0.1:XXXXX - "POST /generate HTTP/1.1" 200 OK
```

#### ✅ Méthode 3 : Vérifier le PDF téléchargé

1. **Ouvrez le PDF** téléchargé avec Adobe Reader ou un autre lecteur PDF
2. **Cliquez droit** sur le PDF → **Propriétés** ou **Document Properties**
3. **Cherchez l'onglet "Pièces jointes"** ou **"Attachments"**
4. **Vous devriez voir** un fichier `factur-x.xml` ou `facture-XXXXX.xml`

**✅ Si vous voyez le fichier XML** → Factur-X fonctionne ! ✅

**❌ Si vous ne voyez pas de fichier XML** → Le PDF n'est pas conforme Factur-X

### Étape 5 : Vérifier le contenu du XML (optionnel)

1. **Extrayez le fichier XML** du PDF (clic droit → Extraire)
2. **Ouvrez le XML** avec un éditeur de texte
3. **Vérifiez** que le XML contient :
   - `<ram:GuidelineSpecifiedDocumentContextParameter>` avec `urn:factur-x.eu:1p0:basic`
   - Les informations de la facture (numéro, date, montants)
   - Les informations du vendeur (SellerTradeParty)
   - Les informations de l'acheteur (BuyerTradeParty)
   - Les lignes d'articles (IncludedSupplyChainTradeLineItem)

## 🔍 Dépannage

### Le PDF se télécharge mais sans XML

**Causes possibles :**
1. Le service Factur-X n'est pas démarré
2. La variable `FACTURX_SERVICE_URL` n'est pas définie
3. Le service Factur-X retourne une erreur

**Solutions :**
1. Vérifiez que le service Factur-X tourne : `curl http://localhost:8000/health`
2. Vérifiez les logs du backend NestJS
3. Vérifiez les logs du service Factur-X

### Erreur "FACTURX_SERVICE_URL non défini"

**Solution :**
1. Vérifiez que le fichier `.env` existe à la racine du projet
2. Vérifiez que `FACTURX_SERVICE_URL=http://localhost:8000` est présent
3. **Redémarrez le backend NestJS** pour charger les variables

### Erreur 500 du service Factur-X

**Vérifiez :**
1. Que la librairie `factur-x` est installée : `pip list | findstr factur`
2. Les logs du service Factur-X pour voir l'erreur exacte
3. Que le XML généré est valide

## 📊 Checklist de test

- [ ] Service Factur-X démarré (port 8000)
- [ ] Backend NestJS démarré (port 3000)
- [ ] Variable `FACTURX_SERVICE_URL` définie dans `.env`
- [ ] Facture créée et publiée dans l'application
- [ ] PDF téléchargé avec succès
- [ ] Logs backend montrent "✅ PDF Factur-X généré via microservice"
- [ ] Logs service Factur-X montrent "200 OK" sur `/generate`
- [ ] PDF contient le fichier XML en pièce jointe

## 🎯 Résultat attendu

Si tout fonctionne correctement :

1. ✅ Le PDF se télécharge rapidement
2. ✅ Les logs montrent que le service Factur-X a été appelé
3. ✅ Le PDF contient le fichier XML intégré
4. ✅ Le PDF est conforme PDF/A-3 et Factur-X

## 💡 Astuce

Pour un test rapide, vous pouvez aussi utiliser l'endpoint `/invoices/:id/xml` pour télécharger directement le XML :

```
GET http://localhost:3000/invoices/{id}/xml
```

Cela vous permet de vérifier que le XML est généré correctement avant même de tester le PDF.
