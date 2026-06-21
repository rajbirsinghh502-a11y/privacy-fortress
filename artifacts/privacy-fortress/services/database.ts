import * as SQLite from 'expo-sqlite';
import { ChatMessage } from '@/types';

let db: SQLite.SQLiteDatabase | null = null;

function xorObfuscate(text: string, key: string): string {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return Buffer.from(result, 'binary').toString('hex');
}

function xorDeobfuscate(hex: string, key: string): string {
  const binary = Buffer.from(hex, 'hex').toString('binary');
  let result = '';
  for (let i = 0; i < binary.length; i++) {
    result += String.fromCharCode(binary.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return result;
}

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    db = await SQLite.openDatabaseAsync('pf_messages.db');
    await db.execAsync(`PRAGMA journal_mode = WAL;`);
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        peer_id TEXT NOT NULL,
        content TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT 'text',
        timestamp INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'sent',
        is_own INTEGER NOT NULL DEFAULT 0,
        file_path TEXT,
        mime_type TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_expires_at ON messages(expires_at);
    `);
  }
  return db;
}

export async function insertMessage(msg: ChatMessage): Promise<void> {
  const database = await getDb();
  const obfuscated = xorObfuscate(msg.content, msg.id);
  await database.runAsync(
    `INSERT OR REPLACE INTO messages
      (id, peer_id, content, type, timestamp, expires_at, status, is_own, file_path, mime_type)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      msg.id,
      msg.peerId,
      obfuscated,
      msg.type,
      msg.timestamp,
      msg.expiresAt,
      msg.status,
      msg.isOwn ? 1 : 0,
      msg.filePath ?? null,
      msg.mimeType ?? null,
    ]
  );
}

export async function loadMessages(): Promise<ChatMessage[]> {
  const database = await getDb();
  const now = Date.now();
  const rows = await database.getAllAsync<any>(
    `SELECT * FROM messages WHERE expires_at > ? ORDER BY timestamp ASC`,
    [now]
  );
  return rows.map((row) => ({
    id: row.id,
    peerId: row.peer_id,
    content: xorDeobfuscate(row.content, row.id),
    type: row.type,
    timestamp: row.timestamp,
    expiresAt: row.expires_at,
    status: row.status,
    isOwn: row.is_own === 1,
    filePath: row.file_path ?? undefined,
    mimeType: row.mime_type ?? undefined,
  }));
}

export async function updateMessageStatus(
  id: string,
  status: ChatMessage['status']
): Promise<void> {
  const database = await getDb();
  await database.runAsync(`UPDATE messages SET status = ? WHERE id = ?`, [status, id]);
}

export async function pruneExpired(): Promise<void> {
  const database = await getDb();
  await database.runAsync(`DELETE FROM messages WHERE expires_at <= ?`, [Date.now()]);
}

export async function wipeAllMessages(): Promise<void> {
  const database = await getDb();
  await database.runAsync(`DELETE FROM messages`);
}

export async function closeDb(): Promise<void> {
  if (db) {
    await db.closeAsync();
    db = null;
  }
}
