import type { ToolCall } from "./types.ts";
import type { ToolDefinition } from "./tools.ts";
import { parseToolArguments } from "./tools.ts";

export const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
export const GROQ_MODEL = "openai/gpt-oss-20b";

export interface GroqMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: { id: string; type: "function"; function: { name: string; arguments: string } }[];
  tool_call_id?: string;
}

export class GroqError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "GroqError";
    this.status = status;
  }
}

export interface StreamGroqOptions {
  apiKey: string;
  model?: string;
  messages: GroqMessage[];
  tools?: ToolDefinition[];
  /** "none" forces a plain text answer. Used on the final round so the
   * model cannot try to call a tool again after the tools are done. */
  toolChoice?: "auto" | "none";
  temperature?: number;
  /** gpt-oss spends tokens on reasoning first, and reasoning counts against
   * this budget. 4096 is the floor that reliably returns real replies. */
  maxTokens?: number;
  onToken?: (text: string) => void;
  signal?: AbortSignal;
}

export interface StreamGroqResult {
  content: string;
  toolCalls: ToolCall[];
}

interface AccumulatedToolCall {
  id: string;
  name: string;
  arguments: string;
}

/**
 * Stream one chat completion from Groq, accumulating any tool calls the
 * model makes. The caller decides what to do with tool calls (run them,
 * then call again with the results). Throws GroqError on HTTP errors:
 * 401 means the key is wrong or missing, 429 means the free tier limit.
 */
export async function streamGroqChat(options: StreamGroqOptions): Promise<StreamGroqResult> {
  const { apiKey, messages, tools, toolChoice, temperature = 0.7, maxTokens = 4096, onToken, signal } = options;
  const model = options.model ?? GROQ_MODEL;

  const res = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      tools: tools && tools.length > 0 ? tools : undefined,
      tool_choice: toolChoice,
      temperature,
      max_tokens: maxTokens,
      stream: true,
    }),
    signal,
  });

  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "");
    let detail = `Groq request failed with status ${res.status}`;
    try {
      const parsed: unknown = JSON.parse(text);
      const message = (parsed as { error?: { message?: string } })?.error?.message;
      if (message) detail = message;
    } catch {
      // Keep the status line when the error body is not JSON.
    }
    throw new GroqError(res.status, detail);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let content = "";
  const toolCallsByIndex = new Map<number, AccumulatedToolCall>();

  const handleDelta = (delta: {
    content?: string;
    tool_calls?: { index: number; id?: string; function?: { name?: string; arguments?: string } }[];
  }): void => {
    if (typeof delta.content === "string" && delta.content.length > 0) {
      content += delta.content;
      onToken?.(delta.content);
    }
    for (const call of delta.tool_calls ?? []) {
      const existing = toolCallsByIndex.get(call.index) ?? { id: "", name: "", arguments: "" };
      if (call.id) existing.id = call.id;
      if (call.function?.name) existing.name = call.function.name;
      if (call.function?.arguments) existing.arguments += call.function.arguments;
      toolCallsByIndex.set(call.index, existing);
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let boundary = buffer.indexOf("\n\n");
    while (boundary !== -1) {
      const event = buffer.slice(0, boundary).trim();
      buffer = buffer.slice(boundary + 2);
      boundary = buffer.indexOf("\n\n");
      if (!event.startsWith("data:")) continue;
      const data = event.slice(5).trim();
      if (data === "[DONE]") break;
      try {
        const parsed: unknown = JSON.parse(data);
        // Groq can report a failed generation as an SSE error event
        // instead of an HTTP error. Surface it instead of silently
        // ending with an empty reply.
        if (parsed && typeof parsed === "object" && "error" in parsed) {
          const { error } = parsed as { error?: { message?: string; code?: string | number; status?: number; type?: string } };
          const rateLimited = error?.status === 429 || String(error?.code) === "429"
            || error?.code === "rate_limit_exceeded" || error?.type === "rate_limit_error";
          throw new GroqError(rateLimited ? 429 : 400, error?.message ?? "Groq reported an error while streaming.");
        }
        const delta = (parsed as { choices?: { delta?: unknown }[] })?.choices?.[0]?.delta;
        if (delta && typeof delta === "object") {
          handleDelta(delta as Parameters<typeof handleDelta>[0]);
        }
      } catch (error) {
        if (error instanceof GroqError) throw error;
        // Skip a malformed SSE event and keep reading.
      }
    }
  }

  const toolCalls: ToolCall[] = [];
  for (const [, acc] of [...toolCallsByIndex].sort(([a], [b]) => a - b)) {
    if (!acc.name) continue;
    const args = parseToolArguments(acc.arguments);
    if (args === null) continue;
    toolCalls.push({ id: acc.id, name: acc.name, arguments: args });
  }
  return { content, toolCalls };
}
