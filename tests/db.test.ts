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
