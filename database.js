const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DB_PATH = path.join(__dirname, 'database.sqlite');
let db;

async function initDB() {
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token TEXT UNIQUE NOT NULL,
      expires_at DATETIME NOT NULL,
      revoked INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  saveDB();
}

function saveDB() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function createUser(name, email, hashedPassword) {
  db.run('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', [name, email, hashedPassword]);
  saveDB();
  const user = findUserByEmail(email);
  return { id: user.id, name: user.name, email: user.email };
}

function findUserByEmail(email) {
  const result = db.exec('SELECT * FROM users WHERE email = ?', [email]);
  if (!result.length || !result[0].values.length) return null;
  const row = result[0].values[0];
  const cols = result[0].columns;
  const user = {};
  cols.forEach((col, i) => { user[col] = row[i]; });
  return user;
}

function findUserById(id) {
  const result = db.exec('SELECT id, name, email, created_at FROM users WHERE id = ?', [id]);
  if (!result.length || !result[0].values.length) return null;
  const row = result[0].values[0];
  const cols = result[0].columns;
  const user = {};
  cols.forEach((col, i) => { user[col] = row[i]; });
  return user;
}

function createRefreshToken(userId) {
  const token = crypto.randomBytes(40).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.run('INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (?, ?, ?)', [userId, token, expiresAt]);
  saveDB();
  return token;
}

function findRefreshToken(token) {
  const result = db.exec('SELECT * FROM refresh_tokens WHERE token = ? AND revoked = 0', [token]);
  if (!result.length || !result[0].values.length) return null;
  const row = result[0].values[0];
  const cols = result[0].columns;
  const rt = {};
  cols.forEach((col, i) => { rt[col] = row[i]; });
  return rt;
}

function revokeRefreshToken(token) {
  db.run('UPDATE refresh_tokens SET revoked = 1 WHERE token = ?', [token]);
  saveDB();
}

function revokeUserRefreshTokens(userId) {
  db.run('UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?', [userId]);
  saveDB();
}

module.exports = { initDB, createUser, findUserByEmail, findUserById, createRefreshToken, findRefreshToken, revokeRefreshToken, revokeUserRefreshTokens };
