# Configuration de la connexion Factur-X

## Problème
Le backend NestJS dans Docker ne peut pas se connecter au service Python Factur-X qui tourne sur Windows.

## Solutions

### Solution 1 : Utiliser l'IP de l'hôte Windows (Recommandé)

1. Trouvez l'IP de votre machine Windows :
   ```powershell
   ipconfig
   ```
   Cherchez l'adresse IPv4 (ex: `192.168.1.100`)

2. Configurez `FACTURX_SERVICE_URL` dans votre backend avec cette IP :
   ```
   FACTURX_SERVICE_URL=http://192.168.1.100:8000
   ```

3. Assurez-vous que le firewall Windows autorise les connexions sur le port 8000

### Solution 2 : Utiliser host.docker.internal (Docker Desktop)

Si vous utilisez Docker Desktop sur Windows :

1. Configurez `FACTURX_SERVICE_URL` :
   ```
   FACTURX_SERVICE_URL=http://host.docker.internal:8000
   ```

2. Vérifiez que le service Python écoute sur `0.0.0.0:8000` (déjà le cas avec `--host 0.0.0.0`)

### Solution 3 : Lancer le service Python dans Docker aussi

Si vous préférez tout avoir dans Docker :

1. Ajoutez le service dans `docker-compose.yml` :
   ```yaml
   facturx-service:
     build: ./facturx-service
     ports:
       - "8000:8000"
     networks:
       - api-network
   ```

2. Configurez `FACTURX_SERVICE_URL` :
   ```
   FACTURX_SERVICE_URL=http://facturx-service:8000
   ```

## Vérification

Pour vérifier que le service est accessible depuis Docker :

```bash
# Depuis le conteneur Docker du backend
docker compose exec api wget -O- http://host.docker.internal:8000/health
# ou
docker compose exec api wget -O- http://192.168.1.100:8000/health
```

Vous devriez voir :
```json
{"status":"ok","facturx_available":true}
```

## Test manuel

Pour tester manuellement l'intégration XML dans PDF :

```bash
cd facturx-service
python generate_facturx.py input.pdf factur-x.xml output.pdf
```

Puis ouvrez `output.pdf` dans Adobe Reader et vérifiez les pièces jointes.
