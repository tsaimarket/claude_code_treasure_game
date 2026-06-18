// SQLite data layer for the treasure game: users + score history.
// Zero external deps — uses Node's built-in node:sqlite (Node 22.5+, stable-ish on 24).
const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const path = require('node:path');

const DB_PATH = path.join(__dirname, 'game.db');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    score INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

// Hashes a plaintext password with a per-user random salt (scrypt).
// Input: password (string), salt (hex string, optional — generated when absent).
// Output: { hash (hex string), salt (hex string) }.
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

// Creates a new user account. Input: username (string), password (string).
// Output: { id (number), username (string) }. Throws if the username is already taken.
function createUser(username, password) {
  const { hash, salt } = hashPassword(password);
  const info = db
    .prepare('INSERT INTO users (username, password_hash, salt, created_at) VALUES (?, ?, ?, ?)')
    .run(username, hash, salt, new Date().toISOString());
  return { id: Number(info.lastInsertRowid), username };
}

// Verifies login credentials in constant time.
// Input: username (string), password (string).
// Output: { id (number), username (string) } when valid, otherwise null.
function verifyUser(username, password) {
  const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!row) return null;
  const { hash } = hashPassword(password, row.salt);
  const ok = crypto.timingSafeEqual(
    Buffer.from(hash, 'hex'),
    Buffer.from(row.password_hash, 'hex')
  );
  return ok ? { id: row.id, username: row.username } : null;
}

// Looks up a username by id. Input: userId (number). Output: username (string) or null.
function getUsername(userId) {
  const row = db.prepare('SELECT username FROM users WHERE id = ?').get(userId);
  return row ? row.username : null;
}

// Records a finished game's score for a user. Input: userId (number), score (number).
// Output: none.
function addScore(userId, score) {
  db.prepare('INSERT INTO scores (user_id, score, created_at) VALUES (?, ?, ?)')
    .run(userId, score, new Date().toISOString());
}

// Fetches a user's best score and 10 most recent scores.
// Input: userId (number).
// Output: { best (number|null), recent: Array<{ score, created_at }> }.
function getUserScores(userId) {
  const best = db.prepare('SELECT MAX(score) AS best FROM scores WHERE user_id = ?').get(userId).best;
  const recent = db
    .prepare('SELECT score, created_at FROM scores WHERE user_id = ? ORDER BY id DESC LIMIT 10')
    .all(userId);
  return { best: best ?? null, recent };
}

module.exports = { createUser, verifyUser, getUsername, addScore, getUserScores };
