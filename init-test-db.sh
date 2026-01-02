#!/bin/bash

# Script pour initialiser la base de données de test
# Utilisation: ./init-test-db.sh

echo "🔧 Initializing test database..."

# Vérifier que mysql est disponible
if ! command -v mysql &> /dev/null; then
    echo "❌ mysql client not found. Installing..."
    apt-get update && apt-get install -y default-mysql-client
fi

# Attendre que MariaDB soit prêt
echo "⏳ Waiting for MariaDB to be ready..."
for i in {1..30}; do
    if mysql -h dbms -u root -prootpassword -e "SELECT 1" &> /dev/null; then
        echo "✅ MariaDB is ready"
        break
    fi
    if [ $i -eq 30 ]; then
        echo "❌ MariaDB did not start in time"
        exit 1
    fi
    sleep 1
done

# Exécuter le script SQL
echo "📝 Running SQL initialization script..."
mysql -h dbms -u root -prootpassword < test/init-test-db.sql

if [ $? -eq 0 ]; then
    echo "✅ Test database initialized successfully"
else
    echo "❌ Failed to initialize test database"
    exit 1
fi

echo ""
echo "Test database ready!"
echo "Connection details:"
echo "  Host: dbms"
echo "  User: api-test"
echo "  Password: testpassword"
echo "  Database: my_invoice_test"
