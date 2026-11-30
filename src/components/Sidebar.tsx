"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { Brain, Moon, Pencil, Plus, Search, Settings, Sun, Trash2, X } from "lucide-react";
import { modelLabel, type ModelId, type ThemePreference } from "@/lib/models";
import type { Conversation } from "@/lib/types";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  assistantName: string;
  memoryCount: number;
  theme: "light" | "dark";
  themePref: ThemePreference;
  model: ModelId;
  searchRef: RefObject<HTMLInputElement | null>;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onRename: (id: string, title: string) => void;
  loading: boolean;
  loadError: boolean;
  onRetry: () => void;
  onClose?: () => void;
  sending: boolean;
  onOpenMemory: () => void;
  onOpenSettings: () => void;
  onCycleTheme: () => void;
}

interface MessageSearchResult {
  conversation: Conversation;
  snippet: string;
  matchedIn: "title" | "message";
}

const relativeTime = new Intl.RelativeTimeFormat("en", { numeric: "auto", style: "short" });

export function formatRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "Now";
  if (minutes < 60) return relativeTime.format(-minutes, "minute");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return relativeTime.format(-hours, "hour");
  const days = Math.floor(hours / 24);
  if (days < 7) return relativeTime.format(-days, "day");
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(timestamp));
}

export default function Sidebar({
  conversations,
  activeId,
  assistantName,
  memoryCount,
  theme,
  themePref,
  model,
  searchRef,
  onSelect,
  onNew,
  onDelete,
  onRename,
  loading,
  loadError,
  onRetry,
  onClose,
  sending,
  onOpenMemory,
  onOpenSettings,
  onCycleTheme,
}: SidebarProps) {
  const [query, setQuery] = useState("");
  const [messageResults, setMessageResults] = useState<MessageSearchResult[]>([]);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const searchSeq = useRef(0);
  const renameInputRef = useRef<HTMLInputElement | null>(null);

  // Focus the rename field only where a keyboard is the primary input.
  // On touch screens the keyboard would pop up uninvited.
  useEffect(() => {
    if (
      renamingId &&
      renameInputRef.current &&
      window.matchMedia("(pointer: fine)").matches
    ) {
      renameInputRef.current.focus();
    }
  }, [renamingId]);

  // Message matches come from the server once the query is long enough
  // to be worth a round trip. Title matches are filtered locally.
  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) return;
    const seq = ++searchSeq.current;
    const timer = setTimeout(() => {
      void fetch(`/api/conversations/search?q=${encodeURIComponent(clean)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data: unknown) => {
          if (seq !== searchSeq.current) return;
          const results = (data as { results?: MessageSearchResult[] } | null)?.results ?? [];
          setMessageResults(results.filter((r) => r.matchedIn === "message"));
        })
        .catch(() => {
          // Title matches still show; the message section stays empty.
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const searching = query.trim().length > 0;
  // Short queries show no message matches, so a stale result never lingers.
  const visibleMessageResults = query.trim().length >= 2 ? messageResults : [];
  const titleMatches = searching
    ? conversations.filter((c) => c.title.toLowerCase().includes(query.trim().toLowerCase()))
    : conversations;
  const nothingFound = searching && titleMatches.length === 0 && visibleMessageResults.length === 0;

  const startRename = (conv: Conversation) => {
    setRenamingId(conv.id);
    setRenameDraft(conv.title);
  };

  const finishRename = (conv: Conversation, save: boolean) => {
    setRenamingId(null);
    const clean = renameDraft.trim();
    if (save && clean && clean !== conv.title) onRename(conv.id, clean);
  };

  const themeLabel =
    themePref === "light" ? "Light mode" : themePref === "dark" ? "Dark mode" : "System theme";

  return (
    <div className="flex h-full w-full flex-col bg-surface">
      <div className="flex items-center gap-2.5 px-3 pt-5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent">
          {assistantName.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold leading-5">{assistantName}</p>
        </div>
        {onClose && (
          <button type="button" className="icon-action ml-auto" aria-label="Close chats" onClick={onClose}>
            <X aria-hidden="true" size={18} />
          </button>
        )}
      </div>

      <div className="px-3 pt-5">
        <button
          type="button"
          onClick={onNew}
          disabled={sending}
          className="action-primary flex w-full items-center justify-center gap-2 rounded-full bg-accent px-3 py-3 text-sm font-medium text-on-accent transition-colors hover:bg-accent-strong disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Plus aria-hidden="true" size={16} strokeWidth={2.5} />
          New chat
        </button>
      </div>

      <div className="px-3 pt-3">
        <div className="flex items-center gap-2 rounded-full border border-line bg-paper px-3.5 py-2.5 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
          <Search aria-hidden="true" size={15} className="shrink-0 text-faint" />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats…"
            aria-label="Search chats"
            name="search"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-faint"
          />
        </div>
      </div>

      <nav aria-label="Chat history" className="mt-3 min-h-0 flex-1 overflow-y-auto px-3 pb-2">
        {loading ? (
          <p role="status" className="px-2 text-detail text-muted">Loading chats…</p>
        ) : loadError ? (
          <div className="px-2 text-detail">
            <p role="alert" className="text-error">Couldn’t load chats.</p>
            <button type="button" onClick={onRetry} className="font-medium text-accent">Retry</button>
          </div>
        ) : conversations.length === 0 && !searching ? (
          <p className="px-2 pt-2 text-[13px] leading-5 text-faint">
            Your chats will appear here.
          </p>
        ) : nothingFound ? (
          <p className="px-2 pt-2 text-[13px] leading-5 text-faint">No chats match that search.</p>
        ) : (
          <>
            <ul className="chat-history space-y-0.5">
              {titleMatches.map((conv) => (
                <li key={conv.id} className="group relative">
                  {renamingId === conv.id ? (
                    <input
                      ref={renameInputRef}
                      value={renameDraft}
                      maxLength={100}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") finishRename(conv, true);
                        if (e.key === "Escape") finishRename(conv, false);
                      }}
                      onBlur={() => finishRename(conv, true)}
                      aria-label="Rename chat"
                      name="rename"
                      autoComplete="off"
                      className="w-full rounded-lg bg-paper px-3 py-2.5 text-sm font-medium leading-5 outline-none ring-2 ring-accent/40"
                    />
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onSelect(conv.id)}
                        aria-current={activeId === conv.id ? "true" : undefined}
                        disabled={sending}
                        className={`w-full px-2 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          activeId === conv.id ? "text-accent" : "text-ink hover:text-accent"
                        }`}
                      >
                        <span className="block truncate pr-9 text-sm font-medium leading-5" title={conv.title}>{conv.title}</span>
                        <time dateTime={new Date(conv.updatedAt).toISOString()} className="mt-0.5 block font-mono text-[11px] leading-4 text-faint tabular-nums">
                          {formatRelativeTime(conv.updatedAt)}
                        </time>
                      </button>
                      <span className="absolute right-2 top-2.5 flex gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                        <button
                          type="button"
                          aria-label={`Rename ${conv.title}`}
                          onClick={() => startRename(conv)}
                          className="rounded-lg p-1.5 text-faint transition-colors hover:bg-surface hover:text-ink"
                        >
                          <Pencil aria-hidden="true" size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${conv.title}`}
                          onClick={() => onDelete(conv.id)}
                          className="rounded-lg p-1.5 text-faint transition-colors hover:bg-surface hover:text-ink"
                        >
                          <Trash2 aria-hidden="true" size={14} />
                        </button>
                      </span>
                    </>
                  )}
                </li>
              ))}
            </ul>
            {visibleMessageResults.length > 0 && (
              <div className="mt-3">
                <p className="px-2 pb-1 font-mono text-[11px] font-medium leading-4 text-faint">In messages</p>
                <ul className="space-y-0.5">
                  {visibleMessageResults.map((result) => (
                    <li key={result.conversation.id}>
                      <button
                        type="button"
                        onClick={() => onSelect(result.conversation.id)}
                        disabled={sending}
                        className="w-full px-2 py-2.5 text-left transition-colors hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <span className="block truncate text-sm font-medium leading-5" title={result.conversation.title}>
                          {result.conversation.title}
                        </span>
                        <span className="mt-0.5 block truncate font-mono text-[11px] leading-4 text-faint">
                          {result.snippet}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </nav>

      <div className="px-3 pb-3 pt-5">
        <button
          type="button"
          onClick={onOpenMemory}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink transition-colors hover:bg-raised focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Brain aria-hidden="true" size={16} className="text-muted" />
          Memory
          <span className="ml-auto font-mono text-[11px] leading-4 text-faint tabular-nums">
            {new Intl.NumberFormat("en").format(memoryCount)} {memoryCount === 1 ? "fact" : "facts"} saved
          </span>
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="mt-0.5 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink transition-colors hover:bg-raised focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Settings aria-hidden="true" size={16} className="text-muted" />
          Settings
        </button>
        <button
          type="button"
          onClick={onCycleTheme}
          className="mt-0.5 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink transition-colors hover:bg-raised focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {theme === "dark" ? (
            <Sun aria-hidden="true" size={16} className="text-muted" />
          ) : (
            <Moon aria-hidden="true" size={16} className="text-muted" />
          )}
          {themeLabel}
        </button>
        <p className="px-2.5 pt-2 text-xs leading-4 text-faint">
          Runs on Groq gpt-oss-{modelLabel(model)}, free tier. Your chats stay on this machine.
        </p>
      </div>
    </div>
  );
}
