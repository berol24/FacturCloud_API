require('dotenv').config();
const mysql = require('mysql2/promise');
const bcryptjs = require('bcryptjs');

async function insertTestUser() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'dbms',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_DATABASE || 'my_invoice',
    });

    const passwordHash = bcryptjs.hashSync('secret123', 10);

    const sql = `
      INSERT INTO \`User\` (prenom, nom, email, password_hash, actif, is_saas_admin, created_at, updated_at) 
      VALUES (?, ?, ?, ?, 1, 0, NOW(), NOW())
      ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)
    `;

    await connection.execute(sql, ['Alice', 'Smith', 'alice@example.com', passwordHash]);
    console.log('✓ Test user alice@example.com inserted successfully');
    console.log('  Password: secret123');
    await connection.end();
  } catch (err) {
    console.error('✗ Error:', err.message);
    process.exit(1);
  }
}

insertTestUser();
