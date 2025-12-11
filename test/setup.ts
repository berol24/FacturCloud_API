// test/setup.ts
// On définit uniquement les variables d'environnement ici.
// La base de données doit être initialisée AVANT de lancer Jest.

process.env.DB_HOST = 'dbms';
process.env.DB_USER = 'api-test';
process.env.DB_PASSWORD = 'testpassword';
process.env.DB_DATABASE = 'my_invoice_test';
process.env.NODE_ENV = 'test';

jest.setTimeout(30000); // Augmente le timeout global pour éviter les erreurs sur les machines lentes
