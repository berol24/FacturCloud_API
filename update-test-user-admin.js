require('dotenv').config();
const mysql = require('mysql2/promise');

async function makeAdmin() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'dbms',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_DATABASE || 'my_invoice',
    });

    const sql = `UPDATE \`User\` SET is_saas_admin = 1 WHERE email = ?`;
    const [res] = await connection.execute(sql, ['alice@example.com']);
    console.log('Updated rows:', res.affectedRows);
    await connection.end();
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

makeAdmin();
