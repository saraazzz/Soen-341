require('dotenv').config();
const mysql = require('mysql2/promise');
const { databaseOptions } = require('./database-options');
const pool = mysql.createPool({
  ...databaseOptions(),
  waitForConnections: true,
  connectionLimit: process.env.VERCEL === '1' ? 2 : 10,
  ...(process.env.VERCEL === '1' ? { maxIdle: 0, idleTimeout: 1000 } : {})
});
// Apply reviewed migrations explicitly, both locally and on the host.
module.exports = { pool };
