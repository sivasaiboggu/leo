import type { Metadata } from "next";
import Link from "next/link";
import DuskField from "@/components/DuskField";

export const metadata: Metadata = {
  title: "About Leo",
  description:
    "Leo is a personal assistant that chats, remembers what you tell it, and looks things up on the web. It runs on your device and your chats stay there.",
};

const SECTIONS = [
  {
    title: "What Leo does",
    body: "Chat, with replies that stream in as they are written. Memory: teach it facts about yourself and it recalls them in later chats when they fit the question. You can see every saved fact and delete any of them. It searches the web when a question needs current information, and it knows today\u2019s date and time.",
  },
  {
    title: "What Leo is not",
    body: "Leo is not connected to any of your accounts. It cannot read your email, calendar, or files. Your chats stay on your machine, in a small database file there.",
  },
  {
    title: "How it works",
    body: "Leo runs on your own machine and talks to Groq\u2019s free tier for the actual replies. If Groq is down or your key is missing, chat stops and Leo tells you so, plainly.",
  },
] as const;

/**
 * About Leo, rebuilt with the updated leo-brand skill: a big display
 * headline with one chalk word, the chalk line, the board framed as
 * a short strip, plain sections with no numbers, and a closing action.
 */
export default function About() {
  return (
    <main className="min-h-dvh bg-paper text-ink">
      <div className="chat-measure relative py-12 sm:py-16">
        <p className="text-[0.8125rem] leading-[1.6] text-faint">
          <Link className="underline" href="/">
            Back to Leo
          </Link>
        </p>
        <h1 className="mt-10 text-display font-medium leading-[1.02] tracking-[-0.02em]">
          Leo is a <span className="font-semibold text-accent">quiet</span> assistant.
        </h1>
        <svg aria-hidden="true" className="chalk-line mt-5" viewBox="0 0 112 12">
          <path pathLength="100" d="M2 7 C 22 4, 42 9, 64 6 S 96 5, 110 7" />
        </svg>
        <p className="mt-5 max-w-[48ch] text-pretty text-reading leading-[1.6] text-muted">
          You talk to it, it answers, it remembers what you tell it, and
          it looks things up on the web when the question needs current
          information.
        </p>

        <div className="dusk-window dusk-window-short mt-10" aria-hidden="true">
          <DuskField controls={false} />
        </div>

        <div className="mt-12 space-y-10">
          {SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="text-section font-medium tracking-[-0.02em]">{section.title}</h2>
              <p className="mt-2 max-w-[60ch] text-pretty leading-[1.7] text-muted">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <p className="mt-12">
          <Link
            href="/"
            className="inline-grid min-h-11 place-items-center rounded-(--radius-control) bg-accent px-6 text-[0.8125rem] font-medium text-on-accent transition-colors hover:bg-accent-strong"
          >
            Open Leo
          </Link>
        </p>
      </div>
    </main>
  );
}
