// Seed Leo with the same two conversations and two memories wave 4 used.
// Run: LEO_DB_PATH=<path> node docs/redesign/wave5/seed.mjs
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const file = process.env.LEO_DB_PATH ?? path.join(process.cwd(), "data", "leo.db");
fs.mkdirSync(path.dirname(file), { recursive: true });
if (fs.existsSync(file)) fs.unlinkSync(file);
const db = new DatabaseSync(file);
db.exec(`
CREATE TABLE conversations (id TEXT PRIMARY KEY, title TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE messages (id TEXT PRIMARY KEY, conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE, role TEXT NOT NULL, content TEXT NOT NULL, used_memories TEXT NOT NULL DEFAULT '[]', created_at INTEGER NOT NULL, attachments TEXT NOT NULL DEFAULT '[]', attachment_text TEXT NOT NULL DEFAULT '[]');
CREATE TABLE memories (id TEXT PRIMARY KEY, fact TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`);
const now = Date.now();
const insConv = db.prepare("INSERT INTO conversations VALUES (?, ?, ?, ?)");
const insMsg = db.prepare("INSERT INTO messages VALUES (?, ?, ?, ?, ?, ?, '[]', '[]')");
const insMem = db.prepare("INSERT INTO memories VALUES (?, ?, ?)");
const mem1 = "mem-gooty", mem2 = "mem-iiit";
insMem.run(mem1, "I am from Gooty", now - 86400000);
insMem.run(mem2, "I study computer science at IIIT Kottayam", now - 86400000);
const c1 = "conv-gooty-weekend", c2 = "conv-remember-me";
insConv.run(c1, "Weekend in Gooty", now - 3600000, now - 3600000);
insConv.run(c2, "What do you remember about me?", now - 7200000, now - 7200000);
let t = now - 3500000;
const msgs = [
  [c1, "user", "I have a free weekend in Gooty. What should I do?", "[]"],
  [c1, "assistant", "Here is a quiet weekend that fits Gooty well:\n\n- Saturday morning: walk up to the Gooty Fort before the sun gets strong\n- Saturday evening: tea at the old town and an early night\n- Sunday morning: a slow breakfast, then read at home\n\nTell me what you enjoy and I will shape it around that.", "[]"],
  [c1, "user", "I like walks and old places. Anything else nearby?", "[]"],
  [c1, "assistant", "The fort is the best of it. The climb is steady, the view opens over the whole town, and the old walls are worth an unhurried hour. Take water and go early.", "[]"],
  [c2, "user", "What do you remember about me?", "[]"],
  [c2, "assistant", "You are from Gooty, and you study computer science at IIIT Kottayam.", `["${mem1}","${mem2}"]`],
];
msgs.forEach(([conv, role, content, used], i) => {
  insMsg.run(`msg-${i + 1}`, conv, role, content, used, t + i * 60000);
});
db.close();
console.log(`seeded ${file}: 2 conversations, 6 messages, 2 memories`);
