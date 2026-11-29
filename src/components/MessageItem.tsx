"use client";

import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";
import type { Message } from "@/lib/types";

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
    <div className="my-4 overflow-hidden rounded-xl border border-line bg-raised">
      <div className="flex items-center justify-between gap-3 px-3 pt-1">
        <span role="status" className="text-xs text-muted">
          {copyStatus === "copied" ? "Code copied" : copyStatus === "failed" ? "Select and copy the code manually." : ""}
        </span>
        <button
          type="button"
          onClick={copy}
          className="flex shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs text-muted hover:text-ink"
        >
          {copyStatus === "copied" ? <Check size={14} /> : <Copy size={14} />}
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
  toolStatus?: string | null;
}

export default function MessageItem({ message, assistantName, memoryById, streaming, toolStatus }: MessageItemProps) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[min(85%,66ch)] whitespace-pre-wrap wrap-anywhere rounded-2xl bg-accent-soft px-4 py-3 text-reading leading-relaxed">
          {message.content}
        </div>
      </div>
    );
  }

  const remembered = message.usedMemories
    .map((id) => memoryById.get(id))
    .filter((fact): fact is string => typeof fact === "string");

  return (
    <div className="flex gap-3">
      <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[13px] font-semibold text-accent">
        {assistantName.charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-[13px] font-medium leading-5 text-muted">{assistantName}</p>
        <div className="message-markdown text-reading text-ink">
          {message.content ? (
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
              {message.content}
            </ReactMarkdown>
          ) : (
            <span role={streaming ? "status" : undefined} className="inline-flex items-center gap-2 text-muted">
              <span className="h-2 w-2 rounded-full bg-accent" />
              {streaming ? toolStatus ?? "Thinking…" : "No reply."}
            </span>
          )}
          {streaming && message.content && (
            <span role="status" className="mt-2 block text-detail text-muted">{toolStatus ?? "Writing reply…"}</span>
          )}
        </div>
        {remembered.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-faint">Used in this reply</span>
            {remembered.map((fact, i) => (
              <span
                key={`${fact}-${i}`}
                className="max-w-full wrap-anywhere rounded-xl bg-accent-soft px-2.5 py-1 text-xs text-accent"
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
