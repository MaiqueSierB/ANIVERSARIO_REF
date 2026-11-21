// Carregado antes de tudo: fuso horário e segredos.
import fs from 'node:fs';
import dotenv from 'dotenv';

// Aniversários são no horário de Brasília (o servidor da Hostinger roda em UTC).
process.env.TZ = process.env.TZ || 'America/Sao_Paulo';

dotenv.config();
// Na Hostinger os segredos ficam fora da public_html, num arquivo que não some nos deploys.
const secretsFile = process.env.SECRETS_FILE || '/home/u243267678/domains/mrbnexus.com.br/.aniversario.env';
if (fs.existsSync(secretsFile)) dotenv.config({ path: secretsFile });
console.log(`Segredos: ${secretsFile} ${fs.existsSync(secretsFile) ? 'encontrado' : 'NÃO encontrado'}; ` +
    ['TOKEN', 'CLIENT_ID', 'GUILD_ID', 'BIRTHDAY_CHANNEL_ID'].map(k => `${k}=${process.env[k] ? 'ok' : 'faltando'}`).join(' '));
