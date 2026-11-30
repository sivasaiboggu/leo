# Leo

Leo is a personal assistant that lives in your browser. You talk to it, it answers, it remembers what you tell it, and it looks things up on the web when the question needs current information.

It is a small app I built for myself, modelled on the way I like an assistant to work: short when a short answer does, deeper when the question needs it, plain words, and no pretending to know things it does not know.

## What it does

- Chat, with replies that stream in as they are written. Stop a reply partway through with the stop button, and copy any reply with one click.
- Memory: teach it facts about yourself ("I am from Gooty", "I study CS at IIIT Kottayam") and it recalls them in later chats when they fit the question. You can see every saved fact and delete any of them.
- Tools: it searches the web through DuckDuckGo when a question needs current information, and it knows today's date and time.
- Model choice: Groq gpt-oss-20b by default, or gpt-oss-120b for harder questions. Pick it in the message composer or in Settings. 120b takes longer and uses more of the free tier.
- File attachments: attach text files or a PDF to a question and Leo reads them before answering. Files are read on your machine and sent to Groq only as part of the question.
- Voice input: dictate a question with the microphone button, using your browser's own speech recognition.
- Search and rename: search chats by title or by what was said in them (Ctrl+K or Cmd+K), and rename any chat. Ctrl+Shift+O (Cmd+Shift+O on a Mac) starts a new chat.
- Settings: change the assistant's name and tone (warm, balanced, concise). Theme is light, dark, or system, which follows your device.
- Export: download any conversation as a Markdown file.
- Light and dark mode, and it works on a phone.

## What it is not

Leo is not Meta's Muse, and it is not connected to any of your accounts. It cannot read your email, calendar, or files. It runs on your own machine, stores chats in a small database file on your machine, and talks to Groq's free tier for the actual replies. If Groq is down or your key is missing, chat stops and Leo tells you so, plainly. The free tier also allows about 8000 tokens a minute, so a few questions in a row can briefly hit the limit; Leo will say so, and the next question a minute later works.

## Run it (under 5 minutes)

1. Clone the repo and install it:

```bash
git clone https://github.com/sivasaiboggu/leo.git
cd leo
npm install
```

2. Get a free Groq API key at console.groq.com. Sign up, create a key, it costs nothing on the free tier.
3. Copy `.env.example` to `.env` and put the key in:

```bash
cp .env.example .env
```

Then edit `.env` so it reads `GROQ_API_KEY=your-key-here`.

4. Start it and open http://localhost:3000:

```bash
npm run dev
```

That is it. The first run creates a `data/leo.db` file for chats, memories, and settings. The key never leaves your machine except to Groq, and it is never written to git.

## How it works

- Next.js App Router, TypeScript strict, Tailwind CSS.
- SQLite through Node's built-in `node:sqlite`. No extra database to install.
- Chat runs through Groq, server side only, streamed with a tool loop: the model can call `search_web` or `get_current_datetime`, Leo runs the tool, and the model answers with the result in hand. The model is `openai/gpt-oss-20b` by default; `openai/gpt-oss-120b` is a setting, and both are validated server side.
- Memory recall is a small deterministic scorer: shared words plus a short concept map for questions like "where am I from?" No embeddings, no extra service.
- Attached PDFs are read with pdfjs-dist's legacy build and its worker, which Leo serves itself from public/pdf.worker.mjs (copied from the installed package on install), so nothing is fetched from a CDN. Leo keeps extracted attachment text in the local chat database and includes it in Markdown exports. Each file contributes up to 20,000 characters. Each request to Groq includes up to 60,000 attachment characters, using current files first and then the most recent files from the same chat.
- Tests: `npm test` covers the chat and settings API routes as well as memory recall, prompt assembly and tone, tool parsing, Groq streaming, the database, model and theme validation, conversation search and rename, and attachment caps and PDF reading. `npm run build` must pass.

## Decisions, in short

- Groq `gpt-oss-20b`, not a paid model: the free tier is enough for one person's assistant. The 4096 token budget matters because this model spends tokens reasoning before it answers.
- SQLite, not Postgres: one user, one machine, zero setup.
- No AI SDK: the streaming and tool loop are about 150 lines of plain fetch code, and plain code is easier to read and fix than a framework's magic.
- Tool calls run in a first pass; the answer comes from a second call with no tools at all. That is deliberate: after a tool result, gpt-oss-20b keeps trying to call a tool again, even with tool_choice "none", and Groq rejects that generation. Passing the results back as a plain message breaks the pattern.
- Cache Components off in Next.js: every API route reads the local database and must run fresh on each request.
- Memory is keyword recall, not embeddings: honest, testable, and free. Embeddings are a v2 idea.
- One accent colour (deep green) on warm paper, one font (Sora). No gradients, no glass, no sparkles.

## Launch checklist

- `.env` has a real `GROQ_API_KEY`
- `npm test` passes
- `npm run build` passes
- `npm run dev`, and one real chat round trip works
- Teach it one fact, start a new chat, ask about it, check it recalls
- Ask a search question ("latest AI news") and check it returns real results
- Export a conversation and open the Markdown file

## What is next (v2 ideas)

- Embeddings for memory recall, so "where do I work?" finds "my internship is at Whispry" even when the words do not overlap.
- Spoken replies.
- Reminders and a daily brief.
- Share a chat as a link.
- A lock for shared machines.
