import sqlite3 from 'sqlite3';

export const db = new sqlite3.Database('db.sqlite');

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      google_id TEXT,
      access_token TEXT,
      refresh_token TEXT
    )
  `);
});
