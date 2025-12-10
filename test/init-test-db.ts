import { DataSource } from 'typeorm';
import { APP_ENTITIES } from '../src/app.entities';

/**
 * Script d'initialisation de la base de données de test
 * À exécuter avant les tests d'intégration
 * 
 * Usage: npx ts-node test/init-test-db.ts
 */

const createTestDatabase = async () => {
  console.log('🔧 Initializing test database...\n');

  // Configuration pour accès root (sans base de données spécifique pour la création)
  const rootDataSource = new DataSource({
    type: 'mariadb',
    host: process.env.DB_HOST || 'dbms',
    port: 3306,
    username: 'root',
    password: 'rootpassword',
    synchronize: false,
    logging: false,
    entities: [],  // Pas d'entités pour cette connexion
  });

  try {
    // Connexion en tant que root
    console.log('📦 Connecting to MariaDB as root...');
    await rootDataSource.initialize();
    console.log('✅ Connected\n');

    // Créer la base de données de test
    console.log('🏗️  Creating test database (my_invoice_test)...');
    await rootDataSource.createQueryRunner().createDatabase('my_invoice_test', true);
    console.log('✅ Database created\n');

    // Connecter à la nouvelle base
    await rootDataSource.destroy();

    const testDataSource = new DataSource({
      type: 'mariadb',
      host: process.env.DB_HOST || 'dbms',
      port: 3306,
      username: 'root',
      password: 'rootpassword',
      database: 'my_invoice_test',
      synchronize: false,
      logging: false,
      entities: APP_ENTITIES,
    });

    console.log('📦 Connecting to test database...');
    await testDataSource.initialize();
    console.log('✅ Connected\n');

    // Synchroniser le schéma (créer les tables)
    console.log('📋 Synchronizing database schema...');
    await testDataSource.synchronize(true);
    console.log('✅ Schema synchronized\n');

    // Créer l'utilisateur de test
    console.log('👤 Creating test user (api-test)...');
    try {
      await testDataSource.query(
        `CREATE USER IF NOT EXISTS 'api-test'@'%' IDENTIFIED BY 'testpassword'`
      );
      console.log('✅ Test user created\n');
    } catch (err: any) {
      if (!err.message.includes('already exists')) {
        throw err;
      }
      console.log('⚠️  Test user already exists\n');
    }

    // Accorder les droits
    console.log('🔐 Granting privileges to test user...');
    await testDataSource.query(
      `GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, INDEX, ALTER 
       ON my_invoice_test.* TO 'api-test'@'%'`
    );
    console.log('✅ Privileges granted\n');

    // Flush privileges
    await testDataSource.query('FLUSH PRIVILEGES');
    console.log('✅ Privileges flushed\n');

    await testDataSource.destroy();

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ Test database initialization completed successfully!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    console.log('Connection details for tests:');
    console.log('  Host: dbms');
    console.log('  Port: 3306');
    console.log('  User: api-test');
    console.log('  Password: testpassword');
    console.log('  Database: my_invoice_test\n');

  } catch (error) {
    console.error('❌ Error during database initialization:');
    console.error(error);
    process.exit(1);
  }
};

createTestDatabase();
