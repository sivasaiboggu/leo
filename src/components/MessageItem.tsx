"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";
import { dotVariants, dotsContainerVariants } from "@/lib/motion-variants";
import type { Message } from "@/lib/types";

function formatTime(timestamp: number): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(
    new Date(timestamp),
  );
}

function CodeBlock({ children }: { children?: React.ReactNode }) {
  const preRef = useRef<HTMLPreElement>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");

  const copy = async () => {
    const text = preRef.current?.innerText ?? "";
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  };

  return (
    <div className="my-4 overflow-hidden rounded-(--radius-control) border border-line bg-raised">
      <div className="flex items-center justify-between gap-3 px-3 pt-1">
        <span role="status" className="text-xs text-ink">
          {copyStatus === "copied" ? "Code copied" : copyStatus === "failed" ? "Select and copy the code manually." : ""}
        </span>
        <button
          type="button"
          onClick={copy}
          className="flex shrink-0 items-center gap-1.5 rounded-(--radius-small) px-2 text-xs text-ink hover:bg-surface"
        >
          {copyStatus === "copied" ? <Check aria-hidden="true" size={16} /> : <Copy aria-hidden="true" size={16} />}
          Copy code
        </button>
      </div>
      <pre ref={preRef} tabIndex={0} className="overflow-x-auto px-4 pb-4 pt-2 font-mono text-detail leading-relaxed focus-visible:outline-offset-[-2px]">
        {children}
      </pre>
    </div>
  );
}

const markdownComponents = {
  a: ({ href, children }: { href?: string; children?: React.ReactNode }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="font-medium text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
    >
      {children}
    </a>
  ),
  pre: ({ children }: { children?: React.ReactNode }) => <CodeBlock>{children}</CodeBlock>,
  ul: ({ children }: { children?: React.ReactNode }) => (
    <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>
  ),
  ol: ({ children }: { children?: React.ReactNode }) => (
    <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>
  ),
  li: ({ children }: { children?: React.ReactNode }) => <li className="leading-[1.6]">{children}</li>,
  p: ({ children }: { children?: React.ReactNode }) => <p className="my-2 leading-[1.6] first:mt-0 last:mb-0">{children}</p>,
  h1: ({ children }: { children?: React.ReactNode }) => (
    <h1 className="mb-2 mt-4 text-xl font-semibold leading-[1.15] first:mt-0">{children}</h1>
  ),
  h2: ({ children }: { children?: React.ReactNode }) => (
    <h2 className="mb-2 mt-4 text-lg font-semibold leading-[1.2] first:mt-0">{children}</h2>
  ),
  h3: ({ children }: { children?: React.ReactNode }) => (
    <h3 className="mb-1 mt-3 text-base font-semibold leading-[1.25] first:mt-0">{children}</h3>
  ),
  blockquote: ({ children }: { children?: React.ReactNode }) => (
    <blockquote className="my-2 border-l-2 border-line-strong pl-4 text-muted">{children}</blockquote>
  ),
  table: ({ children }: { children?: React.ReactNode }) => (
    <div className="my-3 overflow-x-auto">
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  ),
  th: ({ children }: { children?: React.ReactNode }) => (
    <th className="border border-line bg-raised px-3 py-3 text-left font-semibold">{children}</th>
  ),
  td: ({ children }: { children?: React.ReactNode }) => (
    <td className="border border-line px-3 py-3 align-top">{children}</td>
  ),
  hr: () => <hr className="my-4 border-line" />,
};

interface MessageItemProps {
  message: Message;
  assistantName: string;
  memoryById: Map<string, string>;
  streaming?: boolean;
  toolStatus?: string | null;
}

export default function MessageItem({ message, assistantName, memoryById, streaming, toolStatus }: MessageItemProps) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");

  const copyReply = async () => {
    if (!message.content) return;
    try {
      await navigator.clipboard.writeText(message.content);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  };

  if (message.role === "user") {
    return (
      <div className="flex flex-col items-end">
        <p className="mb-1.5 flex items-baseline gap-2 pr-1 text-xs leading-4 text-faint">
          <span className="font-medium text-muted">You</span>
          <time dateTime={new Date(message.createdAt).toISOString()} className="tabular-nums">
            {formatTime(message.createdAt)}
          </time>
        </p>
        <div className="max-w-[min(85%,66ch)] whitespace-pre-wrap wrap-anywhere rounded-(--radius-panel) rounded-br-(--radius-small) border border-line bg-raised px-5 py-3.5 text-reply leading-[1.7] sm:px-6">
          {message.attachments && message.attachments.length > 0 && (
            <p className="mb-1.5 text-xs leading-4 text-muted">
              Attached: {message.attachments.join(", ")}
            </p>
          )}
          {message.content}
        </div>
      </div>
    );
  }

  const remembered = message.usedMemories
    .map((id) => memoryById.get(id))
    .filter((fact): fact is string => typeof fact === "string");

  return (
    <div className="reply-layout">
      <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-(--radius-small) bg-accent text-sm font-semibold text-on-accent">
        {assistantName.charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className="mb-2 flex flex-wrap items-baseline gap-x-2">
          <span className="wrap-anywhere text-detail font-medium leading-5 text-ink">{assistantName}</span>
          <time dateTime={new Date(message.createdAt).toISOString()} className="text-xs leading-4 text-faint tabular-nums">
            {formatTime(message.createdAt)}
          </time>
        </p>
        <div className="message-markdown text-reply text-ink">
          {message.content ? (
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
              {message.content}
            </ReactMarkdown>
          ) : (
            <span role={streaming ? "status" : undefined} className="inline-flex items-center gap-2.5 text-muted">
              {streaming ? (
                <>
                  <motion.span
                    aria-hidden="true"
                    className="thinking-dots"
                    variants={dotsContainerVariants}
                    initial="thinking"
                    animate="thinking"
                  >
                    <motion.span variants={dotVariants} />
                    <motion.span variants={dotVariants} />
                    <motion.span variants={dotVariants} />
                  </motion.span>
                  {toolStatus ?? "Thinking…"}
                </>
              ) : (
                "No reply."
              )}
            </span>
          )}
          {streaming && message.content && (
            <span role="status" className="mt-2 block text-detail text-muted">{toolStatus ?? "Writing reply…"}</span>
          )}
        </div>
        {remembered.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-faint">Used in this reply</span>
            {remembered.map((fact, i) => (
              <span
                key={`${fact}-${i}`}
                className="max-w-full wrap-anywhere rounded-(--radius-pill) bg-accent-soft px-3 py-1 text-xs text-accent-strong"
                title={fact}
              >
                {fact}
              </span>
            ))}
          </div>
        )}
        {!streaming && message.content && (
          <div className="mt-3 flex flex-wrap items-center gap-x-2">
            <button
              type="button"
              onClick={copyReply}
              className="flex items-center gap-1.5 rounded-(--radius-pill) px-3 py-1.5 text-xs text-muted hover:bg-raised hover:text-ink"
            >
              {copyStatus === "copied" ? <Check aria-hidden="true" size={16} /> : <Copy aria-hidden="true" size={16} />}
              Copy reply
            </button>
            <span role="status" className="text-xs text-muted">
              {copyStatus === "copied" ? "Copied" : copyStatus === "failed" ? "Select the reply and copy it manually." : ""}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
