const Database = require("better-sqlite3");

const db = new Database("onelink.db");
db.pragma("foreign_keys = ON");
// Create users table
db.prepare(`
    CREATE TABLE IF NOT EXISTS users (
        user_id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL
    )
`).run();

module.exports = db;