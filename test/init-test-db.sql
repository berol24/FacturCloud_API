-- Script d'initialisation de la base de données de test
-- Ce script crée la base my_invoice_test et l'utilisateur api-test

-- Créer la base de données de test si elle n'existe pas
CREATE DATABASE IF NOT EXISTS my_invoice_test 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- Créer l'utilisateur de test
CREATE USER IF NOT EXISTS 'api-test'@'%' IDENTIFIED BY 'testpassword';

-- Accorder les droits sur la base de test
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, INDEX, ALTER 
ON my_invoice_test.* TO 'api-test'@'%';

-- Accorder aussi les droits de création de table si nécessaire
GRANT CREATE ON my_invoice_test.* TO 'api-test'@'%';

-- Appliquer les changements
FLUSH PRIVILEGES;

-- Sélectionner la base pour les commandes suivantes
USE my_invoice_test;

-- Afficher la création
SELECT 'Database my_invoice_test created successfully' AS message;
