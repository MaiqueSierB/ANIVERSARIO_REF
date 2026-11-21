import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

// DB_PATH aponta para um local que sobrevive aos deploys. Na primeira vez, copia o banco do projeto.
const dbPath = process.env.DB_PATH || 'servidor.sqlite';
if (dbPath !== 'servidor.sqlite' && !fs.existsSync(dbPath)) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  if (fs.existsSync('servidor.sqlite')) {
    fs.copyFileSync('servidor.sqlite', dbPath);
    console.log(`Banco copiado para ${dbPath}`);
  }
}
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