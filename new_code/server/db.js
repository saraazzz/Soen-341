require('dotenv').config();
const mysql = require('mysql2/promise');
const dbConfig = require("./db-config");
const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 10
});


module.exports = { pool };
