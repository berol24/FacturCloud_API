import { APP_ENTITIES } from "../src/app.entities";
import { DataSource } from "typeorm";

process.env.DB_HOST = 'dbms';
process.env.DB_USER = 'api-test';
process.env.DB_PASSWORD = 'testpassword';
process.env.DB_DATABASE = 'my_invoice_test';
process.env.NODE_ENV = 'test';

const AppDataSourceRoot = new DataSource({
  type: "mariadb",
  host: process.env.DB_HOST,
  username: 'root',
  password: 'rootpassword',
  database: process.env.DB_DATABASE,
  entities: APP_ENTITIES,
  synchronize: false,
  logging: false,
})


module.exports = async () => {
  try {
    console.log('🔧 Setting up test database...');
    
    // Connect to the database as `root` for full access      
    const adminDataSource = await AppDataSourceRoot.initialize();
    console.log('✅ Connected to test database as root');

    // Drop all tables and recreate schema
    console.log('🗑️  Dropping and recreating schema...');
    try {
      await adminDataSource.synchronize(true);
      console.log('✅ Schema synchronized');
    } catch (syncError: any) {
      // Si la synchronisation échoue, essayons une approche différente
      console.log('⚠️  Synchronize with dropSchema failed, trying alternative approach...');
      
      // Récupérer toutes les tables
      const queryRunner = adminDataSource.createQueryRunner();
      const tables = await queryRunner.getTables();
      
      // Supprimer les constraints étrangères d'abord
      for (const table of tables) {
        const foreignKeys = table.foreignKeys;
        for (const foreignKey of foreignKeys) {
          await queryRunner.dropForeignKey(table, foreignKey);
        }
      }
      
      // Puis supprimer les tables
      for (const table of tables) {
        await queryRunner.dropTable(table, true);
      }
      
      // Recréer les tables
      await adminDataSource.synchronize(false);
      console.log('✅ Schema recreated');
      
      await queryRunner.release();
    }

    // Set up the test user with limited privileges (to simulate real conditions)
    console.log('👤 Creating test user...');
    try {
      await adminDataSource.query(`CREATE USER IF NOT EXISTS '${process.env.DB_USER}'@'%' IDENTIFIED BY '${process.env.DB_PASSWORD}'`);
      console.log(`✅ User '${process.env.DB_USER}' created/verified`);
    } catch (err: any) {
      if (!err.message.includes('already exists')) {
        throw err;
      }
      console.log(`✅ User '${process.env.DB_USER}' already exists`);
    }

    // Grant privileges
    console.log('🔐 Granting privileges...');
    await adminDataSource.query(`GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, INDEX, ALTER ON \`${process.env.DB_DATABASE}\`.* TO '${process.env.DB_USER}'@'%'`);
    console.log(`✅ Privileges granted to '${process.env.DB_USER}'`);

    // Flush privileges
    await adminDataSource.query(`FLUSH PRIVILEGES;`);
    console.log('✅ Privileges flushed');

    // Close the admin connection
    await adminDataSource.destroy();
    console.log('✅ Test database setup completed\n');

  } catch (error) {
    console.error("❌ Error during test database setup:", error)
    process.exit(1);
  }
}
