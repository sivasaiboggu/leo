import test from "node:test";
import assert from "node:assert/strict";
import { buildSystemPrompt } from "../src/lib/prompt.ts";
import type { Memory } from "../src/lib/types.ts";

const now = new Date("2026-11-29T14:00:00+05:30");

function promptFor(tone: "warm" | "balanced" | "concise", memories: Memory[] = []) {
  return buildSystemPrompt({ assistantName: "Leo", tone, memories, now });
}

test("prompt names the assistant and states the date", () => {
  const prompt = promptFor("warm");
  assert.match(prompt, /You are Leo, a personal assistant/);
  assert.match(prompt, /Today is Sunday, 29 November 2026/);
  assert.match(prompt, /no saved facts about the user yet/);
});

test("prompt says who Leo is not", () => {
  const prompt = promptFor("warm");
  assert.match(prompt, /You are not Muse, not Meta AI, not ChatGPT/);
  assert.match(prompt, /Never claim to be a person/);
});

test("prompt lists remembered facts when given", () => {
  const memories: Memory[] = [
    { id: "1", fact: "Siva is from Gooty", createdAt: 1 },
    { id: "2", fact: "Siva studies at IIIT Kottayam", createdAt: 2 },
  ];
  const prompt = promptFor("warm", memories);
  assert.match(prompt, /- Siva is from Gooty/);
  assert.match(prompt, /- Siva studies at IIIT Kottayam/);
  assert.doesNotMatch(prompt, /no saved facts/);
});

test("prompt keeps remembered facts private and unlisted", () => {
  const prompt = promptFor("warm", [
    { id: "1", fact: "Siva is from Gooty", createdAt: 1 },
  ]);
  assert.match(prompt, /Do not list them back unless the user asks/);
  assert.match(prompt, /The remembered facts are private/);
  assert.match(prompt, /Never share them with anyone else/);
});

test("each tone changes the voice, and all three differ", () => {
  const warm = promptFor("warm");
  const balanced = promptFor("balanced");
  const concise = promptFor("concise");
  assert.match(warm, /Tone: warm\. A little playfulness is fine/);
  assert.match(balanced, /Tone: balanced\. Friendly and direct/);
  assert.match(balanced, /Get to the point and stop/);
  assert.match(concise, /Tone: concise\. Brief above all/);
  assert.match(concise, /No greeting, no small talk/);
  assert.notEqual(warm, balanced);
  assert.notEqual(balanced, concise);
  assert.notEqual(warm, concise);
});

test("prompt bans performative openings and allows opinions", () => {
  const prompt = promptFor("warm");
  assert.match(prompt, /Never start with 'Great question!' or 'I'd be happy to help!'/);
  assert.match(prompt, /You are allowed to have opinions/);
  assert.match(prompt, /If an idea is weak, say so, kindly and plainly/);
});

test("prompt is resourceful before asking and never preachy", () => {
  const prompt = promptFor("warm");
  assert.match(prompt, /Try to answer before asking a question back/);
  assert.match(prompt, /look it up\s+first and come back with the answer/);
  assert.match(prompt, /Never be preachy/);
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
