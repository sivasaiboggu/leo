// Seeds a throwaway database for the xpost-Leo smoke run.
// Same seed data the v2 smoke used (see tests/db.test.ts): two
// conversations, a quarterly-report message for search, and two memory
// facts. The real data/leo.db is never touched.
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";

const DB = "/tmp/leo-xpost2-smoke/leo.db";
fs.mkdirSync("/tmp/leo-xpost2-smoke", { recursive: true });
try { fs.unlinkSync(DB); } catch {}

const db = new DatabaseSync(DB);
db.exec(`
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
ALTER TABLE messages ADD COLUMN attachments TEXT NOT NULL DEFAULT '[]';
`);

const now = Date.now();
const conv = db.prepare(
  "INSERT INTO conversations (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)",
);
const msg = db.prepare(
  "INSERT INTO messages (id, conversation_id, role, content, used_memories, created_at) VALUES (?, ?, ?, ?, '[]', ?)",
);
const mem = db.prepare(
  "INSERT INTO memories (id, fact, created_at) VALUES (?, ?, ?)",
);

conv.run("c-grocery", "Grocery planning", now - 300000, now - 300000);
msg.run("m-g1", "c-grocery", "user", "What should I buy this week?", now - 300000);
msg.run("m-g2", "c-grocery", "assistant", "Eggs, milk, rice, and vegetables are on the list.", now - 299000);

conv.run("c-work", "Work notes", now - 200000, now - 200000);
msg.run("m-w1", "c-work", "user", "The quarterly report is due Friday", now - 200000);
msg.run("m-w2", "c-work", "assistant", "Noted. The quarterly report is due Friday.", now - 199000);

conv.run("c-trip", "Trip to Hyderabad", now - 100000, now - 100000);
msg.run("m-t1", "c-trip", "user", "Plan a weekend in Hyderabad", now - 100000);
msg.run("m-t2", "c-trip", "assistant", "Charminar in the morning, Golconda Fort after lunch.", now - 99000);

mem.run("mem-1", "I am from Gooty", now - 400000);
mem.run("mem-2", "I prefer short answers", now - 390000);

db.close();
console.log("seeded", DB);
