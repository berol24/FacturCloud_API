import { DataSource } from 'typeorm';
import { APP_ENTITIES } from '../src/app.entities';

/**
 * Script d'initialisation de la base de données de test
 * À exécuter avant les tests E2E
 * Crée la base, les tables, et l'utilisateur de test
 */

(async () => {
  const mysql = require('mysql2/promise');
  let testDataSource: DataSource | null = null;

  try {
    console.log('🔧 Initializing test database...\n');
    
    // Créer la base de données
    const connection = await mysql.createConnection({
      host: 'dbms',
      user: 'root',
      password: 'rootpassword',
    });

    console.log('✅ Connected to MariaDB\n');

    console.log('🏗️  Creating test database (my_invoice_test)...');
    try {
      await connection.execute(
        'CREATE DATABASE IF NOT EXISTS my_invoice_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci'
      );
      console.log('✅ Database created\n');
    } catch (err) {
      console.log('⚠️  Database already exists\n');
    }

    // Supprimer toutes les tables existantes (pour un clean slate)
    console.log('🗑️  Cleaning up existing tables...');
    await connection.execute('USE my_invoice_test');
    const [tables] = await connection.execute(
      'SELECT table_name FROM information_schema.tables WHERE table_schema = "my_invoice_test"'
    ) as any;
    
    // Désactiver les contraintes étrangères
    await connection.execute('SET FOREIGN_KEY_CHECKS=0');
    
    for (const table of tables) {
      await connection.execute(`DROP TABLE IF EXISTS \`${table.table_name}\``);
    }
    
    await connection.execute('SET FOREIGN_KEY_CHECKS=1');
    console.log('✅ Tables cleaned\n');

    await connection.end();

    // Synchroniser le schéma avec TypeORM
    console.log('📋 Synchronizing database schema with TypeORM...');
    testDataSource = new DataSource({
      type: 'mariadb',
      host: 'dbms',
      port: 3306,
      username: 'root',
      password: 'rootpassword',
      database: 'my_invoice_test',
      synchronize: false,
      logging: false,
      entities: APP_ENTITIES,
    });

    await testDataSource.initialize();
    await testDataSource.synchronize(false); // Créer les tables sans les supprimer
    console.log('✅ Schema synchronized\n');
    await testDataSource.destroy();

    // Créer l'utilisateur de test
    const conn2 = await mysql.createConnection({
      host: 'dbms',
      user: 'root',
      password: 'rootpassword',
    });

    console.log('👤 Creating test user (api-test)...');
    try {
      await conn2.execute(
        `CREATE USER IF NOT EXISTS 'api-test'@'%' IDENTIFIED BY 'testpassword'`
      );
      console.log('✅ Test user created\n');
    } catch (err: any) {
      console.log('⚠️  Test user already exists\n');
    }

    console.log('🔐 Granting privileges to test user...');
    await conn2.execute(
      `GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, INDEX, ALTER ON my_invoice_test.* TO 'api-test'@'%'`
    );
    await conn2.execute('FLUSH PRIVILEGES');
    console.log('✅ Privileges granted\n');
    await conn2.end();

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ Test database initialization completed!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during database initialization:');
    console.error(error);
    process.exit(1);
  }
})();
