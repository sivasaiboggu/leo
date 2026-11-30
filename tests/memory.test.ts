import test from "node:test";
import assert from "node:assert/strict";
import { recallMemories, tokenize } from "../src/lib/memory.ts";
import type { Memory } from "../src/lib/types.ts";

function memory(id: string, fact: string, createdAt: number): Memory {
  return { id, fact, createdAt };
}

test("tokenize lowercases and drops stopwords", () => {
  assert.deepEqual(tokenize("Where Am I From, really?"), ["really"]);
  assert.deepEqual(tokenize("I study Computer Science"), ["study", "computer", "science"]);
});

test("recall finds a fact by a shared word", () => {
  const memories = [
    memory("1", "Siva is from Gooty, Andhra Pradesh", 100),
    memory("2", "Siva likes filter coffee", 200),
  ];
  const found = recallMemories(memories, "tell me about Gooty");
  assert.deepEqual(found.map((m) => m.id), ["1"]);
});

test("recall answers 'where am I from' through the concept map", () => {
  const memories = [
    memory("1", "Siva is from Gooty, Andhra Pradesh", 100),
    memory("2", "Siva likes filter coffee", 200),
  ];
  const found = recallMemories(memories, "where am I from?");
  assert.deepEqual(found.map((m) => m.id), ["1"]);
});

test("recall answers 'where do I work' through the concept map", () => {
  const memories = [memory("1", "My internship is at Whispry", 100)];
  const found = recallMemories(memories, "where do I work?");
  assert.deepEqual(found.map((m) => m.id), ["1"]);
});

test("recall returns nothing for an unrelated message", () => {
  const memories = [
    memory("1", "Siva is from Gooty, Andhra Pradesh", 100),
    memory("2", "Siva likes filter coffee", 200),
  ];
  assert.deepEqual(recallMemories(memories, "what is the capital of France?"), []);
});

test("recall ranks by shared words, then by recency, and respects the limit", () => {
  const memories = [
    memory("old", "Siva studies computer science", 100),
    memory("new", "Siva studies computer science at IIIT Kottayam", 300),
    memory("mid", "Siva studies physics", 200),
  ];
  const found = recallMemories(memories, "what do I study in computer science?", 2);
  assert.deepEqual(found.map((m) => m.id), ["new", "old"]);
});

test("public questions do not expand into personal location or work memories", () => {
  const memories = [
    memory("1", "I am from Gooty", 100),
    memory("2", "My internship is at Whispry", 200),
  ];
  assert.deepEqual(recallMemories(memories, "Where is the Eiffel Tower?"), []);
  assert.deepEqual(recallMemories(memories, "How does this work?"), []);
});

test("ordinary words that match object properties do not break recall", () => {
  assert.deepEqual(recallMemories([], "What constructor do I use?"), []);
});
