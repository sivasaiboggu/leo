"use client";

import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";
import type { Message } from "@/lib/types";

function CodeBlock({ children }: { children?: React.ReactNode }) {
  const preRef = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const text = preRef.current?.innerText ?? "";
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard is unavailable; the code is still readable in place.
    }
  };

  return (
    <div className="relative my-3">
      <pre
        ref={preRef}
        className="overflow-x-auto rounded-xl bg-raised p-4 font-mono text-[13px] leading-6"
      >
        {children}
      </pre>
      <button
        type="button"
        onClick={copy}
        aria-label="Copy code"
        className="absolute right-2 top-2 flex items-center gap-1 rounded-md bg-surface px-2 py-1 text-xs text-muted shadow-sm ring-1 ring-line transition-colors hover:text-ink"
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
        {copied ? "Copied" : "Copy"}
      </button>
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
  code: ({ className, children }: { className?: string; children?: React.ReactNode }) => {
    const isBlock = className?.includes("language-");
    if (isBlock) return <code className={className}>{children}</code>;
    return (
      <code className="rounded-md bg-raised px-1.5 py-0.5 font-mono text-[0.85em]">{children}</code>
    );
  },
  ul: ({ children }: { children?: React.ReactNode }) => (
    <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>
  ),
  ol: ({ children }: { children?: React.ReactNode }) => (
    <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>
  ),
  li: ({ children }: { children?: React.ReactNode }) => <li className="leading-7">{children}</li>,
  p: ({ children }: { children?: React.ReactNode }) => <p className="my-2 leading-7 first:mt-0 last:mb-0">{children}</p>,
  h1: ({ children }: { children?: React.ReactNode }) => (
    <h1 className="mb-2 mt-4 text-xl font-semibold leading-8 first:mt-0">{children}</h1>
  ),
  h2: ({ children }: { children?: React.ReactNode }) => (
    <h2 className="mb-2 mt-4 text-lg font-semibold leading-7 first:mt-0">{children}</h2>
  ),
  h3: ({ children }: { children?: React.ReactNode }) => (
    <h3 className="mb-1 mt-3 text-base font-semibold leading-6 first:mt-0">{children}</h3>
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
    <th className="border border-line bg-raised px-3 py-2 text-left font-semibold">{children}</th>
  ),
  td: ({ children }: { children?: React.ReactNode }) => (
    <td className="border border-line px-3 py-2 align-top">{children}</td>
  ),
  hr: () => <hr className="my-4 border-line" />,
};

interface MessageItemProps {
  message: Message;
  assistantName: string;
  memoryById: Map<string, string>;
  streaming?: boolean;
}

export default function MessageItem({ message, assistantName, memoryById, streaming }: MessageItemProps) {
  if (message.role === "user") {
    return (
      <div className="animate-message-in flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-raised px-4 py-3 text-[15px] leading-7">
          {message.content}
        </div>
      </div>
    );
  }

  const remembered = message.usedMemories
    .map((id) => memoryById.get(id))
    .filter((fact): fact is string => typeof fact === "string");

  return (
    <div className="animate-message-in flex gap-3">
      <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[13px] font-semibold text-accent">
        {assistantName.charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-[13px] font-medium leading-5 text-muted">{assistantName}</p>
        <div className="text-[15px] text-ink">
          {message.content ? (
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
              {message.content}
            </ReactMarkdown>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-muted">
              <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
              Thinking…
            </span>
          )}
          {streaming && message.content && (
            <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse rounded-sm bg-accent align-middle" />
          )}
        </div>
        {remembered.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-faint">Remembered:</span>
            {remembered.map((fact, i) => (
              <span
                key={`${fact}-${i}`}
                className="max-w-full truncate rounded-full bg-accent-soft px-2.5 py-1 text-xs text-accent"
                title={fact}
              >
                {fact}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
