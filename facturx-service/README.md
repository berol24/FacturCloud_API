# Service Factur-X

Ce service permet d'intégrer un XML Factur-X dans un PDF pour créer un document conforme au standard Factur-X (PDF/A-3 avec XML en pièce jointe).

## Installation

```bash
pip install -r requirements.txt
```

## Utilisation

### 1. Service API (FastAPI)

Démarrer le service :
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Le service expose deux endpoints :
- `GET /health` : Vérifier que le service est disponible
- `POST /generate` : Générer un PDF Factur-X

**Exemple de requête POST /generate :**
```json
{
  "pdfBase64": "base64_encoded_pdf",
  "xml": "<?xml version=\"1.0\"?>...",
  "filename": "facture.pdf"
}
```

**Réponse :**
```json
{
  "pdfBase64": "base64_encoded_facturx_pdf"
}
```

### 2. Script standalone

Pour intégrer manuellement un XML dans un PDF :

```bash
python generate_facturx.py input.pdf factur-x.xml output.pdf
```

Ou sans spécifier le fichier de sortie (crée `input_facturx.pdf`) :
```bash
python generate_facturx.py input.pdf factur-x.xml
```

**Exemple :**
```bash
python generate_facturx.py facture.pdf factur-x.xml facture_facturx.pdf
```

## Fonctionnalités

- ✅ Intègre le XML Factur-X dans le PDF en pièce jointe
- ✅ Génère un PDF/A-3 conforme
- ✅ Supporte les niveaux BASIC, COMFORT, EXTENDED
- ✅ Gestion des erreurs et logging détaillé
- ✅ Service API REST pour intégration facile

## Vérification

Pour vérifier que le XML est bien intégré dans le PDF :
1. Ouvrez le PDF généré dans un lecteur PDF (Adobe Reader, etc.)
2. Cherchez les pièces jointes/attachments
3. Vous devriez voir un fichier `factur-x.xml` attaché

## Docker

Pour construire et lancer le service en Docker :

```bash
docker build -t facturx-service .
docker run -p 8000:8000 facturx-service
```
