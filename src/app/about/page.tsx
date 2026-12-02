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
    number: "01",
    title: "What Leo does",
    body: "Chat, with replies that stream in as they are written. Memory: teach it facts about yourself and it recalls them in later chats when they fit the question. You can see every saved fact and delete any of them. It searches the web when a question needs current information, and it knows today\u2019s date and time.",
  },
  {
    number: "02",
    title: "What Leo is not",
    body: "Leo is not connected to any of your accounts. It cannot read your email, calendar, or files. Your chats stay on your machine, in a small database file there.",
  },
  {
    number: "03",
    title: "How it works",
    body: "Leo runs on your own machine and talks to Groq\u2019s free tier for the actual replies. If Groq is down or your key is missing, chat stops and Leo tells you so, plainly.",
  },
] as const;

/**
 * About Leo, rebuilt with the updated leo-brand skill: readout labels,
 * a bigger display headline with one italic word, the evening framed
 * as a dusk window, numbered sections, and a pill action.
 */
export default function About() {
  return (
    <main className="min-h-dvh bg-paper text-ink">
      <div className="chat-measure relative py-12 sm:py-16">
        <p className="text-[0.8125rem] leading-[1.6] text-faint">
          <Link className="underline" href="/">
            Back to the lamp
          </Link>
        </p>
        <p className="readout mt-10">
          <span aria-hidden="true" className="readout-dot" />
          About Leo
        </p>
        <h1 className="mt-4 text-display font-medium leading-[1.02] tracking-[-0.02em]">
          Leo is a <em className="font-normal italic">quiet</em> assistant.
        </h1>
        <div aria-hidden="true" className="lamplight-rule mt-5 h-0.5 w-12 bg-accent">
          <span className="lamplight-drift" />
        </div>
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
            <section key={section.number}>
              <p className="readout">
                <span aria-hidden="true" className="readout-dot" />
                {section.number}
              </p>
              <h2 className="mt-2 text-section font-medium tracking-[-0.02em]">{section.title}</h2>
              <p className="mt-2 max-w-[60ch] text-pretty leading-[1.7] text-muted">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <p className="mt-12">
          <Link
            href="/"
            className="inline-grid min-h-11 place-items-center rounded-(--radius-pill) bg-accent px-6 text-[0.8125rem] font-medium text-on-accent transition-colors hover:bg-accent-strong"
          >
            Open Leo
          </Link>
        </p>
      </div>
    </main>
  );
}
