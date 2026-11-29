import test from "node:test";
import assert from "node:assert/strict";
import { buildSystemPrompt } from "../src/lib/prompt.ts";
import type { Memory } from "../src/lib/types.ts";

const now = new Date("2026-11-29T14:00:00+05:30");

test("prompt names the assistant and states the date", () => {
  const prompt = buildSystemPrompt({ assistantName: "Leo", tone: "warm", memories: [], now });
  assert.match(prompt, /You are Leo, a personal assistant/);
  assert.match(prompt, /Today is Sunday, 29 November 2026/);
  assert.match(prompt, /no saved facts about the user yet/);
});

test("prompt lists remembered facts when given", () => {
  const memories: Memory[] = [
    { id: "1", fact: "Siva is from Gooty", createdAt: 1 },
    { id: "2", fact: "Siva studies at IIIT Kottayam", createdAt: 2 },
  ];
  const prompt = buildSystemPrompt({ assistantName: "Leo", tone: "warm", memories, now });
  assert.match(prompt, /- Siva is from Gooty/);
  assert.match(prompt, /- Siva studies at IIIT Kottayam/);
  assert.doesNotMatch(prompt, /no saved facts/);
});

test("tone changes the voice line", () => {
  const warm = buildSystemPrompt({ assistantName: "Leo", tone: "warm", memories: [], now });
  const concise = buildSystemPrompt({ assistantName: "Leo", tone: "concise", memories: [], now });
  assert.match(warm, /A little playfulness is fine/);
  assert.match(concise, /Be brief/);
  assert.notEqual(warm, concise);
});

test("prompt uses the custom assistant name and never uses em-dashes", () => {
  const prompt = buildSystemPrompt({ assistantName: "Nova", tone: "balanced", memories: [], now });
  assert.match(prompt, /You are Nova, a personal assistant/);
  assert.doesNotMatch(prompt, /—/);
});

test("prompt falls back to Leo for a blank name", () => {
  const prompt = buildSystemPrompt({ assistantName: "   ", tone: "warm", memories: [], now });
  assert.match(prompt, /You are Leo, a personal assistant/);
});
