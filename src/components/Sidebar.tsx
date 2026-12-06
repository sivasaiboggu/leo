"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { Brain, Moon, Pencil, Plus, Search, Settings, Sun, Trash2, X } from "lucide-react";
import { groupConversationsByDay } from "@/lib/history-groups";
import type { ThemePreference } from "@/lib/models";
import type { Conversation } from "@/lib/types";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  assistantName: string;
  memoryCount: number;
  theme: "light" | "dark";
  themePref: ThemePreference;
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

interface HistoryRowProps {
  conv: Conversation;
  activeId: string | null;
  sending: boolean;
  renamingId: string | null;
  renameDraft: string;
  setRenameDraft: (draft: string) => void;
  savingRename: string | null;
  renameError: string | null;
  renameInputRef: RefObject<HTMLInputElement | null>;
  renameButtons: RefObject<Map<string, HTMLButtonElement>>;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (conv: Conversation) => void;
  onFinishRename: (conv: Conversation, save: boolean, restoreFocus?: boolean) => Promise<void>;
}

/** One history row: title and time on one line, rename and delete on hover. */
function HistoryRow({
  conv,
  activeId,
  sending,
  renamingId,
  renameDraft,
  setRenameDraft,
  savingRename,
  renameError,
  renameInputRef,
  renameButtons,
  onSelect,
  onDelete,
  onRename,
  onFinishRename,
}: HistoryRowProps) {
  return (
    <li className="group relative">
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
              void onFinishRename(conv, e.key === "Enter", true);
            }}
            onBlur={(event) => {
              if (event.currentTarget.parentElement?.contains(event.relatedTarget)) return;
              if (renameError !== conv.id) void onFinishRename(conv, true);
            }}
            readOnly={savingRename === conv.id}
            aria-invalid={renameError === conv.id}
            aria-describedby={renameError === conv.id ? `rename-error-${conv.id}` : undefined}
            aria-label="Rename chat"
            name="rename"
            autoComplete="off"
            className="w-full rounded-(--radius-small) bg-paper px-3 py-3 text-sm font-medium leading-5 ring-2 ring-accent/40"
          />
          {savingRename === conv.id && <p role="status" className="px-2 py-1 text-detail text-muted">Renaming chat…</p>}
          {renameError === conv.id && (
            <div className="px-2 text-detail">
              <p id={`rename-error-${conv.id}`} role="alert">Couldn’t rename the chat.</p>
              <button type="button" className="mr-3 text-accent" onClick={() => void onFinishRename(conv, true, true)}>Retry</button>
              <button type="button" onClick={() => void onFinishRename(conv, false, true)}>Cancel</button>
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
            className={`w-full rounded-(--radius-small) px-3 py-2.5 text-left transition-colors ${
              activeId === conv.id ? "text-accent-strong" : "text-ink hover:bg-raised"
            }`}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="min-w-0 truncate text-sm font-medium leading-5" title={conv.title}>{conv.title}</span>
              <time dateTime={new Date(conv.updatedAt).toISOString()} className="shrink-0 text-xs leading-4 text-faint tabular-nums">
                {formatRelativeTime(conv.updatedAt)}
              </time>
            </span>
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
              onClick={() => onRename(conv)}
              className="rounded-(--radius-small) p-1.5 text-faint transition-colors hover:bg-surface hover:text-ink"
            >
              <Pencil aria-hidden="true" size={16} />
            </button>
            <button
              type="button"
              aria-label={`Delete ${conv.title}`}
              onClick={() => onDelete(conv.id)}
              className="rounded-(--radius-small) p-1.5 text-faint transition-colors hover:bg-surface hover:text-ink"
            >
              <Trash2 aria-hidden="true" size={16} />
            </button>
          </span>
        </>
      )}
    </li>
  );
}

export default function Sidebar({
  conversations,
  activeId,
  assistantName,
  memoryCount,
  theme,
  themePref,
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
  // History reads as days, not one long list: Today, Yesterday,
  // Earlier. A search skips the groups and shows matches flat.
  const historyGroups = searching ? [] : groupConversationsByDay(conversations);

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
      <div className="flex items-center gap-3 px-4 pt-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-(--radius-control) bg-accent text-base font-semibold text-on-accent">
          {assistantName.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[17px] font-medium leading-6">{assistantName}</p>
          <p className="text-xs leading-4 text-faint">On this machine</p>
        </div>
        {onClose && (
          <button type="button" className="icon-action ml-auto" aria-label="Close chats" onClick={onClose}>
            <X aria-hidden="true" size={16} />
          </button>
        )}
      </div>

      <div className="px-4 pt-6">
        <button
          type="button"
          onClick={onNew}
          disabled={sending}
          className="flex w-full items-center justify-center gap-2 rounded-(--radius-control) bg-accent px-4 text-sm font-medium text-on-accent transition-colors hover:bg-accent-strong disabled:bg-raised disabled:text-muted"
        >
          <Plus aria-hidden="true" size={16} />
          New chat
        </button>
      </div>

      <div className="px-4 pt-4">
        <div className="flex items-center gap-2 rounded-(--radius-control) border border-line bg-raised px-4 focus-within:border-accent">
          <Search aria-hidden="true" size={16} className="shrink-0 text-faint" />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => {
              if (e.target.value.trim() !== cleanQuery) setMessageSearch(null);
              setQuery(e.target.value);
            }}
            placeholder="Search chats"
            aria-label="Search chats"
            name="search"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted"
          />
        </div>
      </div>

      <nav aria-label="Chat history" className="mt-4 min-h-0 flex-1 overflow-y-auto px-4 pb-2">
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
            {searching ? (
            <ul className="chat-history space-y-1">
              {titleMatches.map((conv) => (
                <HistoryRow
                  key={conv.id}
                conv={conv}
                activeId={activeId}
                sending={sending}
                renamingId={renamingId}
                renameDraft={renameDraft}
                setRenameDraft={setRenameDraft}
                savingRename={savingRename}
                renameError={renameError}
                renameInputRef={renameInputRef}
                renameButtons={renameButtons}
                onSelect={onSelect}
                onDelete={onDelete}
                onRename={startRename}
                onFinishRename={finishRename}
              />
              ))}
            </ul>
            ) : (
            historyGroups.map((group) => (
              <div key={group.label} className="mt-4 first:mt-1">
                <p className="readout px-3 pb-1.5">{group.label}</p>
                <ul className="chat-history space-y-1">
                  {group.conversations.map((conv) => (
                    <HistoryRow
                      key={conv.id}
                    conv={conv}
                    activeId={activeId}
                    sending={sending}
                    renamingId={renamingId}
                    renameDraft={renameDraft}
                    setRenameDraft={setRenameDraft}
                    savingRename={savingRename}
                    renameError={renameError}
                    renameInputRef={renameInputRef}
                    renameButtons={renameButtons}
                    onSelect={onSelect}
                    onDelete={onDelete}
                    onRename={startRename}
                    onFinishRename={finishRename}
              />
                  ))}
                </ul>
              </div>
            ))
            )}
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
                        className="w-full rounded-(--radius-small) px-3 py-3 text-left transition-colors hover:bg-raised"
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

      <div className="border-t border-line px-4 pb-4 pt-4">
        <button
          type="button"
          onClick={onOpenMemory}
          className="flex w-full items-center gap-2 rounded-(--radius-control) px-3 py-2 text-sm text-ink transition-colors hover:bg-raised"
        >
          <Brain aria-hidden="true" size={16} className="text-muted" />
          Memory
          <span className="ml-auto rounded-(--radius-pill) bg-raised px-2 py-0.5 text-xs leading-4 text-faint tabular-nums">
            {new Intl.NumberFormat("en").format(memoryCount)}
          </span>
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="mt-0.5 flex w-full items-center gap-2 rounded-(--radius-control) px-3 py-2 text-sm text-ink transition-colors hover:bg-raised"
        >
          <Settings aria-hidden="true" size={16} className="text-muted" />
          Settings
        </button>
        <button
          type="button"
          onClick={onCycleTheme}
          suppressHydrationWarning
          className="mt-0.5 flex w-full items-center gap-2 rounded-(--radius-control) px-3 py-2 text-sm text-ink transition-colors hover:bg-raised"
        >
          {theme === "dark" ? (
            <Sun aria-hidden="true" size={16} className="text-muted" />
          ) : (
            <Moon aria-hidden="true" size={16} className="text-muted" />
          )}
          {themeLabel}
        </button>
        <p className="readout px-3 pt-3">
          <span aria-hidden="true" className="readout-dot" />
          Chats stay on this machine
        </p>
      </div>
    </div>
  );
}
