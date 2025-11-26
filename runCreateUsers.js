require('dotenv').config();
const fs = require('fs');
const mysql = require('mysql2');

const sql = fs.readFileSync('./create_users.sql', 'utf8');

const conn = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'c237_supermarketapp',
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  multipleStatements: true // <<-- enable multiple statements
});

conn.connect(err => {
  if (err) {
    console.error('DB connect error:', err);
    process.exit(1);
  }
  conn.query(sql, (err, result) => {
    if (err) {
      console.error('Error running create_users.sql:', err);
      conn.end();
      process.exit(1);
    }
    console.log('create_users.sql applied successfully.');
    conn.end();
  });
});