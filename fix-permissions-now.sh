#!/bin/bash
# Correction immédiate des permissions pour résoudre le 403

echo "🔧 Correction des permissions du dossier assets/images..."

# Le problème : drwx------ (700) empêche le serveur web de lire les fichiers
# Solution : drwxr-xr-x (755) pour le dossier, rw-r--r-- (644) pour les fichiers

# 1. Corriger les permissions du dossier assets/images
sudo chmod 755 /var/www/myinvoice/assets/images
echo "✅ Permissions du dossier corrigées (755)"

# 2. Corriger les permissions de tous les fichiers images
sudo chmod 644 /var/www/myinvoice/assets/images/*.png
echo "✅ Permissions des fichiers corrigées (644)"

# 3. Corriger aussi le dossier parent assets si nécessaire
sudo chmod 755 /var/www/myinvoice/assets
echo "✅ Permissions du dossier assets corrigées (755)"

# 4. Vérification
echo ""
echo "📋 Vérification des permissions:"
ls -la /var/www/myinvoice/assets/images/

# 5. Recharger Nginx
echo ""
echo "🔄 Rechargement de Nginx..."
sudo systemctl reload nginx

echo ""
echo "✅ Correction terminée !"
echo ""
echo "🧪 Test d'accès:"
curl -I https://app.groupe10.glassworks-playground.fr/assets/images/icon.png
