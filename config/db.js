// =============================================
// config/db.js — Pool de connexions MySQL
// =============================================

const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host:            process.env.DB_HOST     || 'localhost',
  port:            parseInt(process.env.DB_PORT) || 3306,
  user:            process.env.DB_USER     || 'saas',
  password:        process.env.DB_PASSWORD || 'saas2026',
  database:        process.env.DB_NAME     || 'gestion_ecole',
  waitForConnections: true,
  connectionLimit:    20,
  queueLimit:          0,
  timezone:           '+00:00',
  charset:            'utf8mb4',
});

// Test de connexion au démarrage
pool.getConnection()
  .then(conn => {
    console.log('✅  MySQL connecté — base:', process.env.DB_NAME);
    conn.release();
  })
  .catch(err => {
    console.error('❌  Erreur connexion MySQL:', err.message);
    process.exit(1);
  });

module.exports = pool;