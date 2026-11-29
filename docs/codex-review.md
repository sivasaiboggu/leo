# Codex review brief for Leo

This file is the brief for a review pass on the Leo codebase, run through
ChatGPT Plus Codex (chatgpt.com/codex, the arjun account). The parent agent
runs the review as a browser task and folds the fixes in afterwards. Codex
does not push. Fixes land through the normal snapshot push.

## What Leo is

A personal assistant web app. Next.js App Router, TypeScript strict,
Tailwind CSS v4, SQLite through Node's built-in `node:sqlite`, Groq
`openai/gpt-oss-20b` free tier for chat, server side only. One user, one
machine, no accounts, no payments. The README states the same in plain
words; flag anything in it that does not match the code.

## Files to read

- `src/lib/db.ts` (SQLite schema and all queries)
- `src/lib/memory.ts` (recall scoring and the concept map)
- `src/lib/prompt.ts` (system prompt assembly)
- `src/lib/tools.ts` (DuckDuckGo search, date/time, tool definitions)
- `src/lib/groq.ts` (streaming Groq client, SSE parsing, tool calls)
- `src/app/api/chat/route.ts` (streaming chat endpoint and the tool loop)
- `src/app/api/conversations/route.ts`, `src/app/api/conversations/[id]/route.ts`,
  `src/app/api/conversations/[id]/export/route.ts`
- `src/app/api/memories/route.ts`, `src/app/api/memories/[id]/route.ts`
- `src/app/api/settings/route.ts`
- `src/app/page.tsx`, `src/components/Sidebar.tsx`,
  `src/components/MessageItem.tsx`, `src/components/Composer.tsx`,
  `src/components/MemoryPanel.tsx`, `src/components/SettingsModal.tsx`
- `src/app/layout.tsx`, `src/app/globals.css`, `next.config.ts`,
  `tsconfig.json`, `package.json`, `README.md`

## Questions to answer

Answer each one with file and line references and a concrete fix, not a
vibe. If a question has a clean answer, say so in one line and move on.

1. Security. Is the Groq key ever sent to the client or logged? Is any
   user input interpolated into SQL, or does every query use a prepared
   statement with parameters? Is markdown rendering safe from injected
   HTML and script? Is there any path traversal in the export filename?
   Is `.env` excluded from git, and is the database file excluded too?
2. Tool loop. Can the model loop forever calling tools? What happens if
   `search_web` throws in the middle of a stream? What happens if the
   model returns a tool call with bad JSON arguments, or a tool name
   that does not exist? What happens if the user message is empty, or
   100,000 characters long?
3. Streaming. Does the SSE parser in `groq.ts` handle a chunk split in
   the middle of a line, or a `[DONE]` arriving with other data? What
   happens when the client disconnects mid-stream? What happens when
   Groq returns an empty completion (reasoning ate the token budget)?
4. Memory. Does the concept map in `memory.ts` over-recall? Try
   adversarial messages and report the worst ones. Is the 5-fact limit
   sensible? A deleted memory disappears from the panel; does an old
   "Remembered" chip handle that gracefully?
5. Next.js 16. Are the async `params` handled correctly in the `[id]`
   routes? Is turning Cache Components off the right call, and is
   anything left that could serve a stale response? Confirm from the
   build output that every API route is dynamic.
6. Data. What happens if `data/leo.db` is deleted while the server is
   running? What if two requests write at the same time? What if the
   disk is full? Is there any case where a message is saved twice?
7. Design. Does it look human-made? Check against the slop list: no
   purple-blue gradients, no glassmorphism, no sparkles, one accent,
   one font, real spacing. Is the empty state honest? Is every button
   live, with no dead controls? Does the layout hold at 390px wide?
8. Tests. What is not covered that should be? Name the three most
   valuable tests to add, and say what each would catch.
9. README. Is anything in it untrue about the code? Flag any claim
   that does not match the implementation, including the test count.

## What a good review returns

A short list, ordered by severity, each item with the file, the line,
what is wrong, and the exact change. No redesigns, no new features,
no dependency swaps unless the current choice is actually broken.
