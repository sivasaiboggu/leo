import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { mkdtempSync, rmSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextRequest } from "next/server.js";
import { getDb, listConversations, listMessages, setSetting } from "../src/lib/db.ts";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/server") return nextResolve("next/server.js", context);
    if (specifier.startsWith("@/")) {
      return nextResolve(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { POST } = await import("../src/app/api/chat/route.ts");
const settings = await import("../src/app/api/settings/route.ts");
const { GET: exportChat } = await import("../src/app/api/conversations/[id]/export/route.ts");
const folder = mkdtempSync(join(tmpdir(), "leo-routes-"));
const file = join(folder, "leo.db");
process.env.LEO_DB_PATH = file;
process.env.GROQ_API_KEY = "test-key";
test.after(() => {
  getDb().close();
  rmSync(folder, { recursive: true, force: true });
});

function request(body: object, method = "POST", signal?: AbortSignal) {
  return new NextRequest("http://localhost/api/chat", {
    method,
    body: JSON.stringify(body),
    signal,
  });
}

function event(delta: object) {
  return `data: ${JSON.stringify({ choices: [{ delta }] })}\n\n`;
}

async function readEvents(response: Response) {
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let wire = "";
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    wire += typeof chunk.value === "string" ? chunk.value : decoder.decode(chunk.value, { stream: true });
  }
  return wire.split("\n\n").flatMap((line) =>
    line.startsWith("data: {") ? [JSON.parse(line.slice(6))] : [],
  );
}

const tool = {
  index: 0,
  id: "time",
  function: { name: "get_current_datetime", arguments: "{}" },
};

test("chat identifies the saved conversation before upstream failure and empty replies", async (t) => {
  for (const upstream of [new Response(null, { status: 500 }), new Response("data: [DONE]\n\n")]) {
    const fetchMock = t.mock.method(globalThis, "fetch", async () => upstream);
    const events = await readEvents(await POST(request({ message: "My question" })));
    const first = events[0];
    assert.equal(first.type, "conversation");
    assert.equal(events[1].type, "error");
    assert.equal(events[1].conversationId, first.conversationId);
    assert.equal(listMessages(getDb(), first.conversationId).length, 1);
    fetchMock.mock.restore();
  }
});

test("a failed second Groq call saves the streamed text and returns its saved message", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () =>
    ++calls === 1
      ? new Response(event({ content: "The time is", tool_calls: [tool] }))
      : new Response(null, { status: 500 }),
  );
  const events = await readEvents(await POST(request({ message: "What time is it?" })));
  const failure = events.at(-1);
  const saved = listMessages(getDb(), failure.conversationId).at(-1);
  assert.equal(failure.type, "error");
  assert.equal(saved?.id, failure.messageId);
  assert.match(saved?.content ?? "", /^The time is\s+.*stopped early/i);
});

test("aborting after a token saves a partial reply without emitting an error", async (t) => {
  const abort = new AbortController();
  const encoder = new TextEncoder();
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) =>
    new Response(new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(event({ content: "Still writing" })));
        init.signal?.addEventListener("abort", () => controller.error(init.signal?.reason), { once: true });
      },
    })),
  );
  const reader = (await POST(request({ message: "Explain this" }, "POST", abort.signal))).body!.getReader();
  const decoder = new TextDecoder();
  let wire = "";
  while (!wire.includes('"type":"token"')) {
    const chunk = await reader.read();
    assert.equal(chunk.done, false);
    wire += typeof chunk.value === "string" ? chunk.value : decoder.decode(chunk.value);
  }
  abort.abort();
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    wire += typeof chunk.value === "string" ? chunk.value : decoder.decode(chunk.value);
  }
  assert.doesNotMatch(wire, /"type":"error"/);
  const id = JSON.parse(wire.split("\n")[0].slice(6)).conversationId;
  assert.match(listMessages(getDb(), id).at(-1)?.content ?? "", /^Still writing\s+.*stopped early/i);
});

test("invalid settings reject without writing any supplied field", async () => {
  setSetting(getDb(), "assistant_name", "Leo");
  const response = await settings.PUT(request({ assistantName: "New name", tone: "invalid" }, "PUT"));
  assert.equal(response.status, 400);
  assert.equal((await (await settings.GET()).json()).settings.assistantName, "Leo");
});

test("invalid stored tone falls back to warm in settings and chat", async (t) => {
  setSetting(getDb(), "tone", "invalid");
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    assert.match(JSON.parse(String(init.body)).messages[0].content, /Tone: warm/);
    return new Response(event({ content: "Hello" }));
  });
  assert.equal((await (await settings.GET()).json()).settings.tone, "warm");
  const events = await readEvents(await POST(request({ message: "Hi" })));
  assert.equal(events.at(-1).type, "done");
});

test("attachments stay available on follow-up and in Markdown export", async (t) => {
  const requests: string[] = [];
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    requests.push(String(init.body));
    return new Response(event({ content: "I read it." }));
  });
  const events = await readEvents(await POST(request({
    message: "Read this",
    attachments: [{ name: "notes.txt", text: "The garden opens at six." }],
  })));
  const conversationId = events.at(-1).conversationId;
  await readEvents(await POST(request({ message: "When does it open?", conversationId })));
  assert.match(requests[1], /The garden opens at six/);
  const exported = await exportChat(request({}), { params: Promise.resolve({ id: conversationId }) });
  assert.match(await exported.text(), /The garden opens at six/);
});

test("the final Groq call explicitly disables tool choice", async (t) => {
  const requests: Record<string, unknown>[] = [];
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    requests.push(JSON.parse(String(init.body)));
    return new Response(requests.length === 1 ? event({ tool_calls: [tool] }) : event({ content: "Noon" }));
  });
  await readEvents(await POST(request({ message: "What time is it?" })));
  assert.equal(requests[1].tool_choice, "none");
  assert.equal(requests[1].tools, undefined);
});

test("a streaming rate limit reports its status to the client", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    new Response('data: {"error":{"code":"rate_limit_exceeded","message":"Rate limit reached"}}\n\n'),
  );
  const events = await readEvents(await POST(request({ message: "Try this" })));
  assert.equal(events.at(-1).status, 429);
});

test("getDb reopens a deleted database and writes to the new file", () => {
  assert.ok(listConversations(getDb()).length > 0);
  unlinkSync(file);
  assert.deepEqual(listConversations(getDb()), []);
  setSetting(getDb(), "tone", "warm");
});

test("chat and settings reject a null JSON body", async () => {
  const nullRequest = (method: string) => new NextRequest("http://localhost", {
    method,
    body: "null",
  });
  assert.equal((await POST(nullRequest("POST"))).status, 400);
  assert.equal((await settings.PUT(nullRequest("PUT"))).status, 400);
});

test("cancelling the response body aborts Groq and preserves the partial text", async (t) => {
  const encoder = new TextEncoder();
  let upstreamSignal: AbortSignal | null | undefined;
  let settleWithoutCancel: () => void = () => {};
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    upstreamSignal = init.signal;
    return new Response(new ReadableStream<Uint8Array>({
      start(controller) {
        settleWithoutCancel = () => controller.close();
        controller.enqueue(encoder.encode(event({ content: "So far" })));
        init.signal?.addEventListener("abort", () => controller.error(init.signal?.reason), { once: true });
      },
    }));
  });
  const reader = (await POST(request({ message: "Keep going" }))).body!.getReader();
  const decoder = new TextDecoder();
  const first = (await reader.read()).value;
  const opening = typeof first === "string" ? first : decoder.decode(first);
  assert.match(opening, /"type":"conversation"/);
  await reader.read();
  await reader.cancel();
  if (!(upstreamSignal as AbortSignal | undefined)?.aborted) settleWithoutCancel();
  assert.equal((upstreamSignal as AbortSignal | undefined)?.aborted, true);
  await new Promise<void>((resolve) => setImmediate(resolve));
  const id = JSON.parse(opening.slice(6)).conversationId;
  assert.match(listMessages(getDb(), id).at(-1)?.content ?? "", /So far[\s\S]*stopped early/);
});
