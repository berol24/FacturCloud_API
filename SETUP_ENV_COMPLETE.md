# ✅ Configuration .env complétée

## Fichier créé

Le fichier `.env` a été créé à la racine du projet avec toutes les variables d'environnement nécessaires.

### Variables configurées

✅ **Base de données**
- `DB_HOST=dbms`
- `DB_PORT=3306`
- `DB_USER=root`
- `DB_PASSWORD=rootpassword`
- `DB_DATABASE=my_invoice`

✅ **JWT**
- `JWT_SECRET=change_this_in_env`
- `JWT_ACCESS_EXPIRES_IN=15m`
- `JWT_REFRESH_EXPIRES_IN=7d`

✅ **Serveur**
- `PORT=3000`
- `NODE_ENV=development`

✅ **Stockage PDF**
- `PDF_STORAGE_DIR=/home/dev/storage/pdfs`

✅ **Service Factur-X** ⭐
- `FACTURX_SERVICE_URL=http://localhost:8000`

## ⚠️ Important

### Sécurité

Le fichier `.env` est dans `.gitignore` et ne sera **PAS** commité dans Git. C'est normal et sécurisé.

**Pour la production**, modifiez les valeurs suivantes :
- `JWT_SECRET` : Utilisez une clé secrète forte et unique
- `DB_PASSWORD` : Utilisez un mot de passe sécurisé
- `FACTURX_SERVICE_URL` : Utilisez l'URL de votre service en production

### Prochaines étapes

1. **Démarrer le service Factur-X** :
   ```bash
   cd facturx-service
   pip install -r requirements.txt
   uvicorn main:app --host 0.0.0.0 --port 8000 --reload
   ```

2. **Vérifier que le service répond** :
   ```bash
   curl http://localhost:8000/health
   ```
   
   Réponse attendue :
   ```json
   {
     "status": "ok",
     "facturx_available": true
   }
   ```

3. **Redémarrer le backend NestJS** pour prendre en compte les variables :
   ```bash
   npm run start:dev
   ```

4. **Vérifier dans les logs** lors de la génération d'un PDF :
   - ✅ Si configuré : `[FacturX] ✅ PDF Factur-X généré via microservice`
   - ❌ Si non configuré : `[FacturX] ⚠️ FACTURX_SERVICE_URL non défini...`

## 📝 Notes

- Le fichier `.env` est maintenant configuré et prêt à l'emploi
- Le service Factur-X doit être démarré **avant** le backend NestJS
- En production, utilisez des variables d'environnement sécurisées (pas de fichier .env)

## 🔍 Vérification

Pour vérifier que la variable est bien chargée, vous pouvez :

1. **Dans le code NestJS**, la variable sera automatiquement disponible via `process.env.FACTURX_SERVICE_URL`

2. **Dans les logs**, lors de la génération d'un PDF, vous verrez :
   - `[FacturX] ✅ PDF Factur-X généré via microservice` si tout fonctionne
   - `[FacturX] ⚠️ FACTURX_SERVICE_URL non défini...` si la variable n'est pas chargée

3. **Tester manuellement** :
   ```bash
   # PowerShell
   $env:FACTURX_SERVICE_URL
   
   # Linux/Mac
   echo $FACTURX_SERVICE_URL
   ```

## ✅ Statut

- [x] Fichier `.env` créé
- [x] Variable `FACTURX_SERVICE_URL` configurée
- [x] Toutes les variables d'environnement définies
- [ ] Service Factur-X démarré (à faire)
- [ ] Backend NestJS redémarré (à faire)
- [ ] Test de génération PDF effectué (à faire)
