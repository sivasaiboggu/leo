import { NextRequest, NextResponse } from "next/server";
import {
  addMessage,
  createConversation,
  getConversation,
  getDb,
  getSetting,
  listMemories,
  listMessages,
  listMessageAttachments,
  titleFromMessage,
} from "@/lib/db";
import { buildAttachmentBlock, MAX_TOTAL_ATTACHMENT_CHARS, sanitizeAttachments } from "@/lib/attachments";
import { recallMemories } from "@/lib/memory";
import { DEFAULT_MODEL, isValidModel } from "@/lib/models";
import { buildSystemPrompt, resolveTone } from "@/lib/prompt";
import { GROQ_TOOLS, formatSearchResults, getCurrentDateTime, searchWeb } from "@/lib/tools";
import { GroqError, streamGroqChat, type GroqMessage } from "@/lib/groq";
import { stoppedReply } from "@/lib/chat-events";

export const dynamic = "force-dynamic";

const MAX_MESSAGE_LENGTH = 8000;

function sse(data: unknown): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

function friendlyErrorMessage(error: unknown): string {
  if (error instanceof GroqError) {
    if (error.status === 401) {
      return "The API key looks wrong or missing. Check GROQ_API_KEY and restart Leo.";
    }
    if (error.status === 429) {
      return "Leo is busy right now. Wait a minute and try again.";
    }
    if (error.message.toLowerCase().includes("tool")) {
      return "Leo tried to look something up and got stuck. Try rephrasing the question.";
    }
    return "Leo could not finish that reply. Try sending your message again.";
  }
  if (error instanceof Error) return error.message;
  return "Leo could not be reached. Check the connection and send the message again.";
}

export async function POST(req: NextRequest): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Chat input must be a JSON object." }, { status: 400 });
  }
  const input = body as { message?: unknown; conversationId?: unknown; attachments?: unknown };
  const message = typeof input.message === "string" ? input.message.trim() : "";
  if (!message) {
    return NextResponse.json({ error: "Message is required." }, { status: 400 });
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      { error: `Message is too long. Keep it under ${MAX_MESSAGE_LENGTH} characters.` },
      { status: 400 },
    );
  }
  const attachments = sanitizeAttachments(input.attachments);

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error: "missing_key",
        message:
          "Chat needs an API key. Add GROQ_API_KEY to your .env file and restart Leo. A free key takes a minute at console.groq.com.",
      },
      { status: 503 },
    );
  }

  const db = getDb();
  const requestedId = typeof input.conversationId === "string" ? input.conversationId : undefined;
  let conversation = requestedId ? getConversation(db, requestedId) : null;
  if (!conversation) {
    conversation = createConversation(db, titleFromMessage(message));
  }
  const conversationId = conversation.id;

  const history = listMessages(db, conversationId).slice(-20);
  const assistantName = getSetting(db, "assistant_name", "Leo");
  const tone = resolveTone(getSetting(db, "tone", "warm"));
  const modelSetting = getSetting(db, "model", DEFAULT_MODEL);
  const model = isValidModel(modelSetting) ? modelSetting : DEFAULT_MODEL;
  const recalled = recallMemories(listMemories(db), message, 5);
  const usedMemoryIds = recalled.map((m) => m.id);
  const systemPrompt = buildSystemPrompt({
    assistantName,
    tone,
    memories: recalled,
    now: new Date(),
  });

  const previousAttachments = listMessageAttachments(db, conversationId, true);
  addMessage(db, conversationId, "user", message, [], attachments.map((a) => a.name), attachments);

  let remainingChars = MAX_TOTAL_ATTACHMENT_CHARS - attachments.reduce((sum, file) => sum + file.text.length, 0);
  const earlierFiles = [];
  for (const files of previousAttachments.values()) {
    if (remainingChars === 0) break;
    for (const file of files) {
      if (remainingChars === 0) break;
      const text = file.text.slice(0, remainingChars);
      earlierFiles.push({ name: file.name, text });
      remainingChars -= text.length;
    }
  }

  const attachmentBlock = buildAttachmentBlock([...attachments, ...earlierFiles]);
  const modelMessage = attachmentBlock ? `${message}\n\n${attachmentBlock}` : message;

  const groqMessages: GroqMessage[] = [
    { role: "system", content: systemPrompt },
    ...history.map((m) => ({ role: m.role, content: m.content }) as GroqMessage),
    { role: "user", content: modelMessage },
  ];

  const encoder = new TextEncoder();
  const cancellation = new AbortController();
  const signal = AbortSignal.any([req.signal, cancellation.signal]);
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (data: unknown) => {
        if (!signal.aborted) controller.enqueue(encoder.encode(sse(data)));
      };
      let fullReply = "";
      const onToken = (text: string) => {
        if (signal.aborted) return;
        send({ type: "token", text });
        fullReply += text;
      };
      const saveReply = (content: string) =>
        addMessage(getDb(), conversationId, "assistant", content, usedMemoryIds);
      try {
        send({ type: "conversation", conversationId });
        signal.throwIfAborted();
        const first = await streamGroqChat({
          apiKey,
          model,
          messages: groqMessages,
          tools: GROQ_TOOLS,
          toolChoice: "auto",
          temperature: 0.7,
          onToken,
          signal,
        });
        signal.throwIfAborted();

        if (first.toolCalls.length > 0) {
          // Run the tools, then answer with a second call that has no
          // tools at all. This matters: gpt-oss-20b keeps trying to call
          // a tool again after a tool result, even with tool_choice
          // "none", and Groq rejects that generation outright. Passing
          // the results back as a plain message breaks the pattern, so
          // the second call just writes the answer.
          const findings: string[] = [];
          for (const call of first.toolCalls) {
            signal.throwIfAborted();
            send({ type: "tool", name: call.name });
            let toolResult: string;
            if (call.name === "search_web") {
              const query = typeof call.arguments.query === "string" ? call.arguments.query : "";
              const count =
                typeof call.arguments.count === "number" ? call.arguments.count : 5;
              try {
                toolResult = query
                  ? formatSearchResults(await searchWeb(query, count, signal))
                  : "No search query was given.";
              } catch {
                toolResult = "The web search failed. Answer from what you know and say the search did not work.";
              }
            } else if (call.name === "get_current_datetime") {
              toolResult = getCurrentDateTime();
            } else {
              toolResult = `Unknown tool: ${call.name}.`;
            }
            findings.push(toolResult);
          }
          const finalMessages: GroqMessage[] = [
            ...groqMessages,
            {
              role: "user",
              content: `Here is some information to help answer:\n\n${findings.join("\n\n")}\n\nAnswer the question above using only what is here. Link the sources you used.`,
            },
          ];
          signal.throwIfAborted();
          await streamGroqChat({
            apiKey,
            model,
            messages: finalMessages,
            temperature: 0.7,
            toolChoice: "none",
            onToken,
            signal,
          });
          signal.throwIfAborted();
        }

        if (!fullReply.trim()) {
          send({ type: "error", conversationId, message: "Leo came back with an empty reply. Try asking again." });
          return;
        }

        const saved = saveReply(fullReply);
        send({ type: "done", conversationId, messageId: saved.id, usedMemories: usedMemoryIds });
      } catch (error) {
        let saved;
        if (fullReply.trim()) {
          try {
            saved = saveReply(stoppedReply(fullReply));
          } catch (saveError) {
            console.error("Could not save the partial chat reply.", saveError);
          }
        }
        send({
          type: "error",
          conversationId,
          message: friendlyErrorMessage(error),
          status: error instanceof GroqError ? error.status : undefined,
          messageId: saved?.id,
          usedMemories: saved?.usedMemories,
        });
      } finally {
        if (!cancellation.signal.aborted) {
          if (!signal.aborted) controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        }
      }
    },
    cancel(reason) {
      cancellation.abort(reason);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
