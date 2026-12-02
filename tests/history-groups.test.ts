import test from "node:test";
import assert from "node:assert/strict";
import { groupConversationsByDay } from "../src/lib/history-groups.ts";
import type { Conversation } from "../src/lib/types.ts";

function conversation(id: string, updatedAt: number): Conversation {
  return { id, title: id, updatedAt, createdAt: updatedAt };
}

test("an empty history has no groups", () => {
  assert.deepEqual(groupConversationsByDay([], new Date("2026-12-02T12:00:00")), []);
});

test("chats group into Today, Yesterday and Earlier in order", () => {
  const now = new Date("2026-12-02T12:00:00");
  const groups = groupConversationsByDay(
    [
      conversation("old", new Date("2026-11-20T09:00:00").getTime()),
      conversation("today", new Date("2026-12-02T08:00:00").getTime()),
      conversation("yesterday", new Date("2026-12-01T20:00:00").getTime()),
      conversation("today-late", new Date("2026-12-02T11:00:00").getTime()),
    ],
    now,
  );
  assert.deepEqual(
    groups.map((g) => g.label),
    ["Today", "Yesterday", "Earlier"],
  );
  assert.deepEqual(
    groups.map((g) => g.conversations.map((c) => c.id)),
    [["today", "today-late"], ["yesterday"], ["old"]],
  );
});

test("a chat from late yesterday still counts as Yesterday", () => {
  const now = new Date("2026-12-02T00:30:00");
  const groups = groupConversationsByDay(
    [conversation("late", new Date("2026-12-01T23:45:00").getTime())],
    now,
  );
  assert.deepEqual(
    groups.map((g) => g.label),
    ["Yesterday"],
  );
});

test("a chat from this morning counts as Today even late at night", () => {
  const now = new Date("2026-12-02T23:30:00");
  const groups = groupConversationsByDay(
    [conversation("morning", new Date("2026-12-02T06:00:00").getTime())],
    now,
  );
  assert.deepEqual(
    groups.map((g) => g.label),
    ["Today"],
  );
});
