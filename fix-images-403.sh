#!/bin/bash
# Script pour diagnostiquer et corriger le problème 403 des images

echo "🔍 Diagnostic du problème 403 des images..."
echo ""

# Définir le chemin de déploiement
DEPLOY_PATH="/var/www/myinvoice"

# 1. Vérifier que le dossier existe
if [ ! -d "$DEPLOY_PATH" ]; then
    echo "❌ Erreur: Le dossier $DEPLOY_PATH n'existe pas!"
    exit 1
fi

# 2. Vérifier si le dossier assets/images existe
echo "📁 Vérification du dossier assets/images..."
if [ ! -d "$DEPLOY_PATH/assets/images" ]; then
    echo "⚠️  Le dossier assets/images n'existe pas!"
    echo "📦 Création du dossier..."
    sudo mkdir -p "$DEPLOY_PATH/assets/images"
    sudo chown myinvoice:myinvoice "$DEPLOY_PATH/assets/images"
    sudo chmod 755 "$DEPLOY_PATH/assets/images"
else
    echo "✅ Le dossier assets/images existe"
fi

# 3. Vérifier les fichiers images
echo ""
echo "🖼️  Vérification des fichiers images..."
IMAGES=("image_dashboard1.png" "login_page.png" "facture_image.png" "image_pdf.png" "placeholder.png" "icon.png")

for img in "${IMAGES[@]}"; do
    if [ -f "$DEPLOY_PATH/assets/images/$img" ]; then
        echo "✅ $img existe"
        ls -lh "$DEPLOY_PATH/assets/images/$img"
    else
        echo "❌ $img N'EXISTE PAS dans $DEPLOY_PATH/assets/images/"
        echo "   Cherchant dans dist/myinvoice/assets/images/..."
        if [ -f "dist/myinvoice/assets/images/$img" ]; then
            echo "   ✅ Trouvé dans dist/myinvoice/assets/images/"
            echo "   📋 Copie du fichier..."
            sudo cp "dist/myinvoice/assets/images/$img" "$DEPLOY_PATH/assets/images/$img"
            sudo chown myinvoice:myinvoice "$DEPLOY_PATH/assets/images/$img"
            sudo chmod 644 "$DEPLOY_PATH/assets/images/$img"
        else
            echo "   ⚠️  Fichier introuvable dans dist/myinvoice/assets/images/"
        fi
    fi
done

# 4. Corriger le propriétaire de tous les fichiers
echo ""
echo "👤 Correction du propriétaire..."
sudo chown -R myinvoice:myinvoice "$DEPLOY_PATH/assets"

# 5. Corriger les permissions des dossiers (755)
echo ""
echo "📂 Correction des permissions des dossiers..."
sudo find "$DEPLOY_PATH/assets" -type d -exec chmod 755 {} \;

# 6. Corriger les permissions des fichiers (644)
echo ""
echo "📄 Correction des permissions des fichiers..."
sudo find "$DEPLOY_PATH/assets" -type f -exec chmod 644 {} \;

# 7. Vérification finale
echo ""
echo "✅ Vérification finale des permissions:"
ls -la "$DEPLOY_PATH/assets/images/" | head -10

# 8. Vérifier la configuration Nginx
echo ""
echo "🔍 Vérification de la configuration Nginx..."
if sudo nginx -t 2>&1 | grep -q "successful"; then
    echo "✅ Configuration Nginx valide"
    echo "🔄 Rechargement de Nginx..."
    sudo systemctl reload nginx
else
    echo "❌ Erreur dans la configuration Nginx:"
    sudo nginx -t
fi

echo ""
echo "✅ Diagnostic terminé!"
echo ""
echo "📋 Pour tester, vérifiez que les fichiers sont accessibles:"
echo "   curl -I https://app.groupe10.glassworks-playground.fr/assets/images/icon.png"
