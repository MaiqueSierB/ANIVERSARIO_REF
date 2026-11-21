import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

// DB_PATH aponta para um local que sobrevive aos deploys (na Hostinger, fora da pasta do app).
const dbPath = process.env.DB_PATH || 'servidor.sqlite';
fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true });
const db = new Database(dbPath);

// Cria a tabela de aniversários
db.prepare(`
  CREATE TABLE IF NOT EXISTS birthdays (
    name TEXT,
    user_id TEXT PRIMARY KEY,
    birthday TEXT,
    image_url TEXT
  )
`).run();

// NOVA TABELA: Regista as mensagens de aniversário que já foram enviadas
db.prepare(`
  CREATE TABLE IF NOT EXISTS sent_messages (
    user_id TEXT,
    date TEXT,
    PRIMARY KEY (user_id, date)
  )
`).run();

export default db;