import test from "node:test";
import assert from "node:assert/strict";
import {
  addMemory,
  addMessage,
  createConversation,
  deleteConversation,
  deleteMemory,
  getConversation,
  getSetting,
  listConversations,
  listMemories,
  listMessages,
  openTestDb,
  renameConversation,
  searchConversations,
  setSetting,
  titleFromMessage,
} from "../src/lib/db.ts";

test("conversations and messages round-trip", () => {
  const db = openTestDb();
  const conv = createConversation(db, "Hello there");
  assert.equal(conv.title, "Hello there");
  assert.equal(listConversations(db).length, 1);
  assert.equal(getConversation(db, conv.id)?.title, "Hello there");
  assert.equal(getConversation(db, "missing"), null);

  const userMsg = addMessage(db, conv.id, "user", "Hi Leo");
  const assistantMsg = addMessage(db, conv.id, "assistant", "Hi Siva", ["mem-1"]);
  const messages = listMessages(db, conv.id);
  assert.equal(messages.length, 2);
  assert.equal(messages[0].id, userMsg.id);
  assert.equal(messages[1].content, "Hi Siva");
  assert.deepEqual(messages[1].usedMemories, ["mem-1"]);
  assert.equal(assistantMsg.role, "assistant");

  assert.equal(deleteConversation(db, conv.id), true);
  assert.equal(listConversations(db).length, 0);
  assert.deepEqual(listMessages(db, conv.id), []);
});

test("memories reject empties and duplicates, and delete works", () => {
  const db = openTestDb();
  assert.equal(addMemory(db, "   "), null);
  const first = addMemory(db, "  Siva is from Gooty  ");
  assert.ok(first);
  assert.equal(first?.fact, "Siva is from Gooty");
  assert.equal(addMemory(db, "siva is from gooty"), null);
  assert.equal(listMemories(db).length, 1);
  assert.equal(deleteMemory(db, first!.id), true);
  assert.equal(deleteMemory(db, first!.id), false);
  assert.deepEqual(listMemories(db), []);
});

test("settings fall back and round-trip", () => {
  const db = openTestDb();
  assert.equal(getSetting(db, "assistant_name", "Leo"), "Leo");
  setSetting(db, "assistant_name", "Nova");
  assert.equal(getSetting(db, "assistant_name", "Leo"), "Nova");
  setSetting(db, "assistant_name", "Leo");
  assert.equal(getSetting(db, "assistant_name", "Nova"), "Leo");
});

test("renameConversation trims, caps, and rejects empty or missing", () => {
  const db = openTestDb();
  const conv = createConversation(db, "First chat");
  assert.equal(renameConversation(db, conv.id, "  Renamed chat  "), true);
  assert.equal(getConversation(db, conv.id)?.title, "Renamed chat");
  assert.equal(renameConversation(db, conv.id, "x".repeat(150)), true);
  assert.equal(getConversation(db, conv.id)?.title, "x".repeat(100));
  assert.equal(renameConversation(db, conv.id, "   "), false);
  assert.equal(renameConversation(db, "missing", "New"), false);
  assert.equal(getConversation(db, conv.id)?.title, "x".repeat(100));
});

test("searchConversations finds title and message matches with snippets", () => {
  const db = openTestDb();
  const a = createConversation(db, "Grocery planning");
  addMessage(db, a.id, "user", "Buy apples and milk for the week");
  const b = createConversation(db, "Work notes");
  addMessage(db, b.id, "user", "The quarterly report is due Friday");
  createConversation(db, "Random");
  addMessage(db, b.id, "assistant", "Nothing about groceries here");

  assert.deepEqual(searchConversations(db, ""), []);
  assert.deepEqual(searchConversations(db, "   "), []);

  const title = searchConversations(db, "grocery");
  assert.equal(title.length, 1);
  assert.equal(title[0].conversation.id, a.id);
  assert.equal(title[0].matchedIn, "title");
  assert.equal(title[0].snippet, "Grocery planning");

  const msg = searchConversations(db, "quarterly");
  assert.equal(msg.length, 1);
  assert.equal(msg[0].conversation.id, b.id);
  assert.equal(msg[0].matchedIn, "message");
  assert.match(msg[0].snippet, /quarterly report/);

  // % and _ are literal, not wildcards.
  assert.deepEqual(searchConversations(db, "%"), []);
  assert.deepEqual(searchConversations(db, "_"), []);

  // Results cap at 20.
  for (let i = 0; i < 25; i++) {
    const conv = createConversation(db, `Cap test ${i}`);
    addMessage(db, conv.id, "user", "zebra");
  }
  assert.equal(searchConversations(db, "zebra").length, 20);
});

test("messages keep attachment names", () => {
  const db = openTestDb();
  const conv = createConversation(db, "With files");
  const msg = addMessage(db, conv.id, "user", "What is in this?", [], ["notes.pdf", "data.csv"]);
  assert.deepEqual(msg.attachments, ["notes.pdf", "data.csv"]);
  assert.deepEqual(listMessages(db, conv.id)[0].attachments, ["notes.pdf", "data.csv"]);
  const plain = addMessage(db, conv.id, "assistant", "Here it is");
  assert.deepEqual(plain.attachments, []);
});

test("titleFromMessage cuts long titles at a word boundary", () => {
  assert.equal(titleFromMessage("hello"), "hello");
  assert.equal(
    titleFromMessage("Please explain in plain words how a transformer model actually works"),
    "Please explain in plain words how a transformer model...",
  );
  assert.equal(
    titleFromMessage("a".repeat(100)),
    "a".repeat(60) + "...",
  );
});

test("same-millisecond search matches prefer the last inserted message", () => {
  const db = openTestDb();
  const chat = createConversation(db, "Notes");
  const first = addMessage(db, chat.id, "user", "needle first");
  addMessage(db, chat.id, "assistant", "needle second");
  db.exec("UPDATE messages SET created_at = 1");
  assert.equal(listMessages(db, chat.id)[0].id, first.id);
  assert.equal(searchConversations(db, "needle")[0].snippet, "needle second");
  db.close();
});

test("duplicate message matches do not hide other matching conversations", () => {
  const db = openTestDb();
  const first = createConversation(db, "First");
  const second = createConversation(db, "Second");
  addMessage(db, first.id, "user", "needle");
  addMessage(db, first.id, "assistant", "needle");
  addMessage(db, second.id, "user", "needle");
  db.prepare("UPDATE messages SET created_at = CASE WHEN conversation_id = ? THEN 2 ELSE 1 END").run(first.id);
  assert.equal(searchConversations(db, "needle").length, 2);
  db.close();
});
