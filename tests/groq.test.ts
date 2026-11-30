import test from "node:test";
import assert from "node:assert/strict";
import { GroqError, streamGroqChat } from "../src/lib/groq.ts";

const originalFetch = globalThis.fetch;

function sseResponse(chunks: string[]): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  return new Response(stream, { status: 200, headers: { "Content-Type": "text/event-stream" } });
}

function sseData(payload: unknown): string {
  return `data: ${JSON.stringify(payload)}\n\n`;
}

test("streamGroqChat assembles streamed tokens", async () => {
  let capturedUrl = "";
  let capturedBody: Record<string, unknown> = {};
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    capturedUrl = String(url);
    capturedBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
    return sseResponse([
      sseData({ choices: [{ delta: { content: "Hello" } }] }),
      sseData({ choices: [{ delta: { content: " there" } }] }),
      "data: [DONE]\n\n",
    ]);
  }) as typeof fetch;
  try {
    const result = await streamGroqChat({
      apiKey: "test-key",
      messages: [{ role: "user", content: "hi" }],
    });
    assert.equal(result.content, "Hello there");
    assert.deepEqual(result.toolCalls, []);
    assert.equal(capturedUrl, "https://api.groq.com/openai/v1/chat/completions");
    assert.equal(capturedBody.model, "openai/gpt-oss-20b");
    assert.equal(capturedBody.stream, true);
    assert.equal(capturedBody.max_tokens, 4096);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("streamGroqChat accumulates tool calls split across chunks", async () => {
  globalThis.fetch = (async () =>
    sseResponse([
      sseData({
        choices: [
          {
            delta: {
              tool_calls: [
                { index: 0, id: "call_1", function: { name: "search_web", arguments: "" } },
              ],
            },
          },
        ],
      }),
      sseData({
        choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: '{"qu' } }] } }],
      }),
      sseData({
        choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: 'ery": "news"}' } }] } }],
      }),
      "data: [DONE]\n\n",
    ])) as typeof fetch;
  try {
    const result = await streamGroqChat({
      apiKey: "test-key",
      messages: [{ role: "user", content: "latest news?" }],
      tools: [
        {
          type: "function",
          function: {
            name: "search_web",
            description: "Search the web.",
            parameters: { type: "object", properties: { query: { type: "string" } } },
          },
        },
      ],
    });
    assert.equal(result.content, "");
    assert.equal(result.toolCalls.length, 1);
    assert.equal(result.toolCalls[0].id, "call_1");
    assert.equal(result.toolCalls[0].name, "search_web");
    assert.deepEqual(result.toolCalls[0].arguments, { query: "news" });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("streamGroqChat throws GroqError with the API message on HTTP errors", async () => {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ error: { message: "Invalid API Key" } }), { status: 401 })) as typeof fetch;
  try {
    await assert.rejects(
      streamGroqChat({ apiKey: "bad-key", messages: [{ role: "user", content: "hi" }] }),
      (error: unknown) => {
        assert.ok(error instanceof GroqError);
        assert.equal((error as GroqError).status, 401);
        assert.equal((error as GroqError).message, "Invalid API Key");
        return true;
      },
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("streamGroqChat throws GroqError when the stream carries an error event", async () => {
  globalThis.fetch = (async () =>
    sseResponse([
      sseData({ choices: [{ delta: { content: "half an" } }] }),
      sseData({ error: { message: "Tool choice is none, but model called a tool", type: "invalid_request_error" } }),
      "data: [DONE]\n\n",
    ])) as typeof fetch;
  try {
    await assert.rejects(
      streamGroqChat({ apiKey: "test-key", messages: [{ role: "user", content: "hi" }] }),
      (error: unknown) => {
        assert.ok(error instanceof GroqError);
        assert.match((error as GroqError).message, /Tool choice is none/);
        return true;
      },
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("streamGroqChat sends tool_choice when given", async () => {
  let capturedBody: Record<string, unknown> = {};
  globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    capturedBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
    return sseResponse([sseData({ choices: [{ delta: { content: "done" } }] }), "data: [DONE]\n\n"]);
  }) as typeof fetch;
  try {
    await streamGroqChat({
      apiKey: "test-key",
      messages: [{ role: "user", content: "hi" }],
      tools: [
        {
          type: "function",
          function: {
            name: "search_web",
            description: "Search the web.",
            parameters: { type: "object", properties: { query: { type: "string" } } },
          },
        },
      ],
      toolChoice: "none",
    });
    assert.equal(capturedBody.tool_choice, "none");
    assert.equal((capturedBody.tools as unknown[]).length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
test("streamGroqChat passes the model option through", async () => {
  let capturedBody: Record<string, unknown> = {};
  globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    capturedBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
    return sseResponse([sseData({ choices: [{ delta: { content: "ok" } }] }), "data: [DONE]\n\n"]);
  }) as typeof fetch;
  try {
    const result = await streamGroqChat({
      apiKey: "test-key",
      model: "openai/gpt-oss-120b",
      messages: [{ role: "user", content: "hi" }],
    });
    assert.equal(result.content, "ok");
    assert.equal(capturedBody.model, "openai/gpt-oss-120b");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("streamGroqChat skips a malformed SSE event and keeps reading", async () => {
  globalThis.fetch = (async () =>
    sseResponse([
      "data: this is not json\n\n",
      sseData({ choices: [{ delta: { content: "ok" } }] }),
      "data: [DONE]\n\n",
    ])) as typeof fetch;
  try {
    const result = await streamGroqChat({
      apiKey: "test-key",
      messages: [{ role: "user", content: "hi" }],
    });
    assert.equal(result.content, "ok");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("tool calls follow stream index even when ids and arrival order differ", async (t) => {
  t.mock.method(globalThis, "fetch", async () => sseResponse([sseData({
    choices: [{ delta: { tool_calls: [
      { index: 1, id: "alpha", function: { name: "search_web", arguments: "{}" } },
      { index: 0, id: "zulu", function: { name: "get_current_datetime", arguments: "{}" } },
    ] } }],
  })]));
  const result = await streamGroqChat({ apiKey: "test-key", messages: [] });
  assert.deepEqual(result.toolCalls.map((call) => call.id), ["zulu", "alpha"]);
});
