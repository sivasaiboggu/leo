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
  onRename: (id: string, title: string) => Promise<void>;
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
  const [messageSearch, setMessageSearch] = useState<{
    query: string;
    results: MessageSearchResult[] | null;
  } | null>(null);
  const [searchAttempt, setSearchAttempt] = useState(0);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [renameError, setRenameError] = useState<string | null>(null);
  const [savingRename, setSavingRename] = useState<string | null>(null);
  const renamePending = useRef(false);
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const renameButtons = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    if (renamingId) {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }
  }, [renamingId]);

  // Message matches come from the server once the query is long enough
  // to be worth a round trip. Title matches are filtered locally.
  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void fetch(`/api/conversations/search?q=${encodeURIComponent(clean)}`, { signal: controller.signal })
        .then(async (res) => {
          if (!res.ok) throw new Error("Could not search messages");
          const data = (await res.json()) as { results: MessageSearchResult[] };
          if (!controller.signal.aborted) {
            setMessageSearch({ query: clean, results: data.results.filter((r) => r.matchedIn === "message") });
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) setMessageSearch({ query: clean, results: null });
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, searchAttempt]);

  const cleanQuery = query.trim();
  const searching = cleanQuery.length > 0;
  const matchingSearch = cleanQuery.length >= 2 && messageSearch?.query === cleanQuery ? messageSearch : null;
  const searchingMessages = cleanQuery.length >= 2 && !matchingSearch;
  const searchFailed = matchingSearch?.results === null;
  const visibleMessageResults = matchingSearch?.results ?? [];
  const titleMatches = searching
    ? conversations.filter((c) => c.title.toLowerCase().includes(query.trim().toLowerCase()))
    : conversations;
  const nothingFound = searching && !searchingMessages && !searchFailed && titleMatches.length === 0 && visibleMessageResults.length === 0;

  const startRename = (conv: Conversation) => {
    setRenameError(null);
    setRenamingId(conv.id);
    setRenameDraft(conv.title);
  };

  const finishRename = async (conv: Conversation, save: boolean, restoreFocus = false) => {
    if (renamePending.current) return;
    const clean = renameDraft.trim();
    if (save && clean && clean !== conv.title) {
      renamePending.current = true;
      setSavingRename(conv.id);
      setRenameError(null);
      try {
        await onRename(conv.id, clean);
      } catch {
        setRenameError(conv.id);
        return;
      } finally {
        renamePending.current = false;
        setSavingRename(null);
      }
    }
    setRenameError(null);
    setRenamingId(null);
    if (restoreFocus) requestAnimationFrame(() => renameButtons.current.get(conv.id)?.focus());
  };

  const themeLabel =
    themePref === "light" ? "Light theme" : themePref === "dark" ? "Dark theme" : "System theme";

  return (
    <div className="flex h-full w-full flex-col bg-paper">
      <div className="flex items-center gap-3 px-5 pt-5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-(--radius-control) bg-accent-soft text-sm font-semibold text-accent">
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

      <div className="px-4 pt-6">
        <button
          type="button"
          onClick={onNew}
          disabled={sending}
          className="action-primary flex w-full items-center justify-start gap-2 rounded-(--radius-control) border border-line-strong bg-surface px-3 text-sm font-medium text-accent transition-colors hover:bg-accent-soft disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Plus aria-hidden="true" size={16} strokeWidth={2.5} />
          New chat
        </button>
      </div>

      <div className="px-4 pt-4">
        <div className="flex items-center gap-2 rounded-(--radius-control) border border-line bg-raised px-3 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
          <Search aria-hidden="true" size={15} className="shrink-0 text-faint" />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => {
              if (e.target.value.trim() !== cleanQuery) setMessageSearch(null);
              setQuery(e.target.value);
            }}
            placeholder="Search chats…"
            aria-label="Search chats"
            name="search"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-faint"
          />
        </div>
      </div>

      <nav aria-label="Chat history" className="mt-5 min-h-0 flex-1 overflow-y-auto px-4 pb-2">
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
            <ul className="chat-history space-y-1">
              {titleMatches.map((conv) => (
                <li key={conv.id} className="group relative">
                  {renamingId === conv.id ? (
                    <div>
                      <input
                        ref={renameInputRef}
                        value={renameDraft}
                        maxLength={100}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key !== "Enter" && e.key !== "Escape") return;
                          e.preventDefault();
                          void finishRename(conv, e.key === "Enter", true);
                        }}
                        onBlur={(event) => {
                          if (event.currentTarget.parentElement?.contains(event.relatedTarget)) return;
                          if (renameError !== conv.id) void finishRename(conv, true);
                        }}
                        readOnly={savingRename === conv.id}
                        aria-invalid={renameError === conv.id}
                        aria-describedby={renameError === conv.id ? `rename-error-${conv.id}` : undefined}
                        aria-label="Rename chat"
                        name="rename"
                        autoComplete="off"
                        className="w-full rounded-(--radius-small) bg-paper px-3 py-2.5 text-sm font-medium leading-5 outline-none ring-2 ring-accent/40"
                      />
                      {savingRename === conv.id && <p role="status" className="px-2 py-1 text-detail text-muted">Renaming chat…</p>}
                      {renameError === conv.id && (
                        <div className="px-2 text-detail">
                          <p id={`rename-error-${conv.id}`} role="alert">Couldn’t rename the chat.</p>
                          <button type="button" className="mr-3 text-accent" onClick={() => void finishRename(conv, true, true)}>Retry</button>
                          <button type="button" onClick={() => void finishRename(conv, false, true)}>Cancel</button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onSelect(conv.id)}
                        aria-current={activeId === conv.id ? "true" : undefined}
                        disabled={sending}
                        className={`w-full rounded-(--radius-small) px-3 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          activeId === conv.id ? "text-accent" : "text-ink hover:text-accent"
                        }`}
                      >
                        <span className="block truncate pr-24 text-sm font-medium leading-5" title={conv.title}>{conv.title}</span>
                        <time dateTime={new Date(conv.updatedAt).toISOString()} className="mt-0.5 block text-xs leading-4 text-faint tabular-nums">
                          {formatRelativeTime(conv.updatedAt)}
                        </time>
                      </button>
                      <span className="history-actions absolute right-1 top-1/2 flex -translate-y-1/2 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                        <button
                          type="button"
                          aria-label={`Rename ${conv.title}`}
                          ref={(button) => {
                            if (button) renameButtons.current.set(conv.id, button);
                            else renameButtons.current.delete(conv.id);
                          }}
                          disabled={savingRename !== null}
                          onClick={() => startRename(conv)}
                          className="rounded-(--radius-small) p-1.5 text-faint transition-colors hover:bg-surface hover:text-ink"
                        >
                          <Pencil aria-hidden="true" size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${conv.title}`}
                          onClick={() => onDelete(conv.id)}
                          className="rounded-(--radius-small) p-1.5 text-faint transition-colors hover:bg-surface hover:text-ink"
                        >
                          <Trash2 aria-hidden="true" size={14} />
                        </button>
                      </span>
                    </>
                  )}
                </li>
              ))}
            </ul>
            {searchingMessages && <p role="status" className="px-3 py-2 text-detail text-muted">Searching messages…</p>}
            {searchFailed && (
              <div className="px-3 py-2 text-detail">
                <p role="alert">Couldn’t search messages.</p>
                <button type="button" className="font-medium text-accent" onClick={() => {
                  setMessageSearch(null);
                  setSearchAttempt((attempt) => attempt + 1);
                }}>Retry</button>
              </div>
            )}
            {visibleMessageResults.length > 0 && (
              <div className="mt-3">
                <p className="px-2 pb-1 text-xs font-medium leading-4 text-faint">In messages</p>
                <ul className="space-y-0.5">
                  {visibleMessageResults.map((result) => (
                    <li key={result.conversation.id}>
                      <button
                        type="button"
                        onClick={() => onSelect(result.conversation.id)}
                        disabled={sending}
                        className="w-full rounded-(--radius-small) px-3 py-2.5 text-left transition-colors hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <span className="block truncate text-sm font-medium leading-5" title={result.conversation.title}>
                          {result.conversation.title}
                        </span>
                        <span className="mt-0.5 block truncate text-xs leading-4 text-faint">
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

      <div className="px-4 pb-4 pt-6">
        <button
          type="button"
          onClick={onOpenMemory}
          className="flex w-full items-center gap-2.5 rounded-(--radius-small) px-2.5 py-2 text-sm text-ink transition-colors hover:bg-raised focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Brain aria-hidden="true" size={16} className="text-muted" />
          Memory
          <span className="ml-auto text-xs leading-4 text-faint tabular-nums">
            {new Intl.NumberFormat("en").format(memoryCount)} {memoryCount === 1 ? "fact" : "facts"} saved
          </span>
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="mt-0.5 flex w-full items-center gap-2.5 rounded-(--radius-small) px-2.5 py-2 text-sm text-ink transition-colors hover:bg-raised focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Settings aria-hidden="true" size={16} className="text-muted" />
          Settings
        </button>
        <button
          type="button"
          onClick={onCycleTheme}
          className="mt-0.5 flex w-full items-center gap-2.5 rounded-(--radius-small) px-2.5 py-2 text-sm text-ink transition-colors hover:bg-raised focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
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
