const mysql = require('mysql2/promise');

async function testConnection() {
  try {
    const connection = await mysql.createConnection({
      host: 'dbms',
      user: 'root',
      password: 'lecontinent237',
      database: 'my_invoice',
      port: 3306
    });
    
    console.log('✅ Connexion réussie !');
    await connection.end();
  } catch (error) {
    console.error('❌ Erreur de connexion:', error.message);
  }
}

testConnection();