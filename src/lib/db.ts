import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { sanitizeAttachments, type AttachmentInput } from "./attachments.ts";
import type { Conversation, Memory, Message, Role } from "./types.ts";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  used_memories TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS memories (
  id TEXT PRIMARY KEY,
  fact TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id, created_at);
`;

let sharedDb: DatabaseSync | null = null;
let sharedFile: string | null = null;

// Keep databases created before attachment support readable.
function ensureAttachmentColumns(db: DatabaseSync): void {
  const columns = db.prepare("PRAGMA table_info(messages)").all() as { name: string }[];
  if (!columns.some((c) => c.name === "attachments")) {
    db.exec("ALTER TABLE messages ADD COLUMN attachments TEXT NOT NULL DEFAULT '[]'");
  }
  if (!columns.some((c) => c.name === "attachment_text")) {
    db.exec("ALTER TABLE messages ADD COLUMN attachment_text TEXT NOT NULL DEFAULT '[]'");
  }
}

/** The app database. Uses LEO_DB_PATH when set, otherwise data/leo.db. */
export function getDb(): DatabaseSync {
  if (sharedDb && sharedFile && sharedFile !== ":memory:" && !fs.existsSync(/*turbopackIgnore: true*/ sharedFile)) {
    sharedDb.close();
    sharedDb = null;
  }
  if (!sharedDb) {
    const file = process.env.LEO_DB_PATH ?? path.join(process.cwd(), "data", "leo.db");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const db = openDb(file);
    sharedDb = db;
    sharedFile = file;
  }
  return sharedDb;
}

/** A throwaway database for tests. Pass ":memory:" for an in-memory one. */
export function openTestDb(file = ":memory:"): DatabaseSync {
  return openDb(file);
}

function openDb(file: string): DatabaseSync {
  const db = new DatabaseSync(file);
  try {
    db.exec(SCHEMA);
    ensureAttachmentColumns(db);
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

function parseUsedMemories(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

export function createConversation(db: DatabaseSync, title: string): Conversation {
  const now = Date.now();
  const conv: Conversation = {
    id: randomUUID(),
    title: title.trim() || "New chat",
    createdAt: now,
    updatedAt: now,
  };
  db.prepare("INSERT INTO conversations (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)").run(
    conv.id,
    conv.title,
    conv.createdAt,
    conv.updatedAt,
  );
  return conv;
}

export function listConversations(db: DatabaseSync): Conversation[] {
  const rows = db
    .prepare("SELECT id, title, created_at, updated_at FROM conversations ORDER BY updated_at DESC, rowid DESC")
    .all() as { id: string; title: string; created_at: number; updated_at: number }[];
  return rows.map((r) => ({ id: r.id, title: r.title, createdAt: r.created_at, updatedAt: r.updated_at }));
}

export function getConversation(db: DatabaseSync, id: string): Conversation | null {
  const row = db
    .prepare("SELECT id, title, created_at, updated_at FROM conversations WHERE id = ?")
    .get(id) as { id: string; title: string; created_at: number; updated_at: number } | undefined;
  if (!row) return null;
  return { id: row.id, title: row.title, createdAt: row.created_at, updatedAt: row.updated_at };
}

export function deleteConversation(db: DatabaseSync, id: string): boolean {
  db.prepare("DELETE FROM messages WHERE conversation_id = ?").run(id);
  const result = db.prepare("DELETE FROM conversations WHERE id = ?").run(id);
  return result.changes > 0;
}

/**
 * Rename a conversation. The title is trimmed and cut to 100 characters.
 * Returns false when the new title is empty or the conversation is missing.
 */
export function renameConversation(db: DatabaseSync, id: string, title: string): boolean {
  const clean = title.trim();
  if (!clean) return false;
  const result = db
    .prepare("UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?")
    .run(clean.slice(0, 100), Date.now(), id);
  return result.changes > 0;
}

export interface SearchResult {
  conversation: Conversation;
  /** Short text around the match; the title itself for title matches. */
  snippet: string;
  matchedIn: "title" | "message";
}

function escapeLike(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

function messageSnippet(content: string, query: string): string {
  const flat = content.replace(/\s+/g, " ");
  const at = flat.toLowerCase().indexOf(query.toLowerCase());
  if (at === -1) return flat.slice(0, 80);
  const start = Math.max(0, at - 40);
  const end = Math.min(flat.length, at + query.length + 40);
  return (start > 0 ? "..." : "") + flat.slice(start, end) + (end < flat.length ? "..." : "");
}

/**
 * Search conversations by title and by message text. Title matches come
 * first, then message matches for conversations not already listed.
 * At most 20 results; the query is escaped so % and _ are literal.
 */
export function searchConversations(db: DatabaseSync, query: string): SearchResult[] {
  const clean = query.trim();
  if (!clean) return [];
  const pattern = `%${escapeLike(clean)}%`;
  const results: SearchResult[] = [];
  const seen = new Set<string>();

  const titleRows = db
    .prepare(
      "SELECT id, title, created_at, updated_at FROM conversations WHERE title LIKE ? ESCAPE '\\' ORDER BY updated_at DESC, rowid DESC LIMIT 20",
    )
    .all(pattern) as { id: string; title: string; created_at: number; updated_at: number }[];
  for (const row of titleRows) {
    seen.add(row.id);
    results.push({
      conversation: { id: row.id, title: row.title, createdAt: row.created_at, updatedAt: row.updated_at },
      snippet: row.title,
      matchedIn: "title",
    });
  }

  if (results.length < 20) {
    const messageRows = db
      .prepare(
        `SELECT c.id, c.title, c.created_at, c.updated_at, m.content
         FROM conversations c JOIN messages m ON m.conversation_id = c.id
         WHERE m.content LIKE ? ESCAPE '\\'
         ORDER BY m.created_at DESC, m.rowid DESC LIMIT 40`,
      )
      .all(pattern) as {
      id: string;
      title: string;
      created_at: number;
      updated_at: number;
      content: string;
    }[];
    for (const row of messageRows) {
      if (results.length >= 20) break;
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      results.push({
        conversation: { id: row.id, title: row.title, createdAt: row.created_at, updatedAt: row.updated_at },
        snippet: messageSnippet(row.content, clean),
        matchedIn: "message",
      });
    }
  }
  return results;
}

export function touchConversation(db: DatabaseSync, id: string): void {
  db.prepare("UPDATE conversations SET updated_at = ? WHERE id = ?").run(Date.now(), id);
}

export function addMessage(
  db: DatabaseSync,
  conversationId: string,
  role: Role,
  content: string,
  usedMemories: string[] = [],
  attachments: string[] = [],
  attachmentText: AttachmentInput[] = [],
): Message {
  const msg: Message = {
    id: randomUUID(),
    conversationId,
    role,
    content,
    usedMemories,
    attachments,
    createdAt: Date.now(),
  };
  db.prepare(
    "INSERT INTO messages (id, conversation_id, role, content, used_memories, attachments, attachment_text, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(
    msg.id,
    msg.conversationId,
    msg.role,
    msg.content,
    JSON.stringify(msg.usedMemories),
    JSON.stringify(msg.attachments),
    JSON.stringify(attachmentText),
    msg.createdAt,
  );
  touchConversation(db, conversationId);
  return msg;
}

export function listMessages(db: DatabaseSync, conversationId: string): Message[] {
  const rows = db
    .prepare(
      "SELECT id, conversation_id, role, content, used_memories, attachments, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at ASC, rowid ASC",
    )
    .all(conversationId) as {
    id: string;
    conversation_id: string;
    role: string;
    content: string;
    used_memories: string;
    attachments: string;
    created_at: number;
  }[];
  return rows.map((r) => ({
    id: r.id,
    conversationId: r.conversation_id,
    role: r.role as Role,
    content: r.content,
    usedMemories: parseUsedMemories(r.used_memories),
    attachments: parseUsedMemories(r.attachments ?? "[]"),
    createdAt: r.created_at,
  }));
}

export function listMessageAttachments(
  db: DatabaseSync,
  conversationId: string,
  newestOnly = false,
): Map<string, AttachmentInput[]> {
  const rows = db.prepare(
    `SELECT id, attachment_text FROM messages
     WHERE conversation_id = ? AND attachment_text != '[]'
     ORDER BY created_at DESC, rowid DESC ${newestOnly ? "LIMIT 3" : ""}`,
  ).all(conversationId) as { id: string; attachment_text: string }[];
  return new Map(rows.map((row) => [row.id, sanitizeAttachments(JSON.parse(row.attachment_text))]));
}

export function listMemories(db: DatabaseSync): Memory[] {
  const rows = db
    .prepare("SELECT id, fact, created_at FROM memories ORDER BY created_at DESC, rowid DESC")
    .all() as { id: string; fact: string; created_at: number }[];
  return rows.map((r) => ({ id: r.id, fact: r.fact, createdAt: r.created_at }));
}

/** Adds a fact. Returns null when the fact is empty or already saved. */
export function addMemory(db: DatabaseSync, fact: string): Memory | null {
  const clean = fact.trim().replace(/\s+/g, " ");
  if (!clean) return null;
  const existing = db
    .prepare("SELECT id FROM memories WHERE lower(fact) = lower(?)")
    .get(clean) as { id: string } | undefined;
  if (existing) return null;
  const memory: Memory = { id: randomUUID(), fact: clean, createdAt: Date.now() };
  db.prepare("INSERT INTO memories (id, fact, created_at) VALUES (?, ?, ?)").run(
    memory.id,
    memory.fact,
    memory.createdAt,
  );
  return memory;
}

export function deleteMemory(db: DatabaseSync, id: string): boolean {
  return db.prepare("DELETE FROM memories WHERE id = ?").run(id).changes > 0;
}

export function getSetting(db: DatabaseSync, key: string, fallback: string): string {
  const row = db.prepare("SELECT value FROM settings WHERE key = ?").get(key) as
    | { value: string }
    | undefined;
  return row ? row.value : fallback;
}

export function setSetting(db: DatabaseSync, key: string, value: string): void {
  db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?").run(
    key,
    value,
    value,
  );
}

/** Short title from the first user message, cut at a word boundary. */
export function titleFromMessage(text: string): string {
  const clean = text.trim().replace(/\s+/g, " ");
  if (clean.length <= 60) return clean;
  const cut = clean.slice(0, 60);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 30 ? cut.slice(0, lastSpace) : cut).trim() + "...";
}
