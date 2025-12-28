# Comment voir le Factur-X - Guide Rapide

## 🎯 Objectif
Voir le PDF Factur-X et son XML intégré.

---

## 📄 Étape 1 : Obtenir le PDF

### Via l'interface web
1. Connectez-vous à MyInvoice
2. Allez dans la liste des factures
3. Cliquez sur une facture **publiée** (état `publie`)
4. Cliquez sur "Télécharger PDF" ou "Voir PDF"

### Via l'API
```bash
GET http://localhost:3000/factures/{id}/pdf
```

---

## 🔍 Étape 2 : Voir le PDF (partie visuelle)

**Ouvrez le PDF** avec :
- ✅ Adobe Acrobat Reader (gratuit)
- ✅ Chrome / Edge / Firefox (glissez-déposez le fichier)
- ✅ N'importe quel lecteur PDF

**Vous verrez** : La facture visuelle avec toutes les informations (client, articles, totaux, etc.)

---

## 📋 Étape 3 : Voir le XML (métadonnées)

### Méthode simple avec Adobe Acrobat Reader

1. **Ouvrez le PDF** avec Adobe Acrobat Reader
2. **Cliquez sur l'icône des pièces jointes** (📎) dans la barre latérale gauche
   - Ou : `Outils` → `Pièces jointes` → `Afficher les pièces jointes`
3. **Vous verrez** : `facture-{id}.xml`
4. **Double-cliquez** sur le fichier XML pour l'extraire
5. **Ouvrez le fichier XML** avec :
   - Notepad++ (recommandé)
   - VS Code
   - N'importe quel éditeur de texte
   - Ou glissez-déposez dans Chrome pour voir avec coloration

### Méthode alternative avec PDF-XChange Editor

1. **Ouvrez le PDF** avec PDF-XChange Editor
2. **Onglet "Commentaires"** ou "Attachments"
3. **Trouvez le fichier XML**
4. **Clic droit** → `Enregistrer sous`
5. **Ouvrez le fichier XML** extrait

---

## ✅ Vérification rapide

**Pour vérifier que votre PDF contient bien le XML :**

1. Ouvrez le PDF avec Adobe Reader
2. Cherchez l'icône des pièces jointes (📎)
3. ✅ **Si vous voyez** `facture-{id}.xml` → Votre PDF est bien un Factur-X !
4. ❌ **Si vous ne voyez rien** → Le PDF n'est pas un Factur-X

---

## 📊 Résumé visuel

```
PDF Factur-X
├── 📄 Partie visuelle (PDF)
│   └── Ouvrez avec n'importe quel lecteur PDF
│
└── 📋 Partie XML (métadonnées)
    └── Adobe Reader → Pièces jointes → Extraire le XML
        └── Ouvrir le XML avec un éditeur de texte
```

---

## 🛠️ Outils recommandés

| Outil | Usage | Gratuit ? |
|-------|-------|-----------|
| **Adobe Acrobat Reader** | Voir PDF + Extraire XML | ✅ Oui |
| **PDF-XChange Editor** | Voir PDF + Extraire XML | ✅ Oui |
| **Notepad++** | Visualiser le XML | ✅ Oui |
| **VS Code** | Visualiser le XML | ✅ Oui |
| **Chrome/Edge** | Visualiser le XML | ✅ Oui |

---

## 💡 Astuce

**Pour voir le XML rapidement :**
1. Ouvrez le PDF avec Adobe Reader
2. Extrayez le XML
3. Glissez-déposez le fichier XML dans Chrome
4. Le navigateur affichera le XML avec coloration syntaxique automatique !

---

**Besoin d'aide ?** Consultez le guide complet : `FACTUR-X-GUIDE-COMPLET.md`

