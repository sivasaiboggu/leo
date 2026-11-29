"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Download, Menu, Trash2, X } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import MessageItem from "@/components/MessageItem";
import Composer from "@/components/Composer";
import MemoryPanel from "@/components/MemoryPanel";
import Overlay from "@/components/Overlay";
import SettingsModal from "@/components/SettingsModal";
import type { AssistantSettings, Conversation, Memory, Message } from "@/lib/types";

interface ChatEvent {
  type: string;
  text?: string;
  name?: string;
  conversationId?: string;
  messageId?: string;
  usedMemories?: string[];
  message?: string;
}

function getThemeSnapshot(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function subscribeToThemeChange(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

const SUGGESTIONS = [
  "What do you remember about me?",
  "Search the web for the latest AI news",
  "What day is it today?",
];

const TOOL_LABELS: Record<string, string> = {
  search_web: "Searching the web…",
  get_current_datetime: "Checking the time…",
};

function setChatUrl(id: string | null, mode: "push" | "replace") {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set("chat", id);
  else url.searchParams.delete("chat");
  if (url.href === window.location.href) return;
  if (mode === "push") window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}

export default function Home() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [historyState, setHistoryState] = useState<"loading" | "ready" | "error">("loading");
  const [chatState, setChatState] = useState<"loading" | "ready" | "error">("ready");
  const [rejectedMessage, setRejectedMessage] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [settings, setSettings] = useState<AssistantSettings>({ assistantName: "Leo", tone: "warm" });
  const [sending, setSending] = useState(false);
  const [toolStatus, setToolStatus] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [keyMissing, setKeyMissing] = useState(false);
  const [memoryState, setMemoryState] = useState<"loading" | "ready" | "error">("loading");
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // The theme lives on the <html> class (set by the inline script in the
  // layout before hydration). Read it as external state so the toggle
  // always matches what is on screen, without an effect.
  const theme = useSyncExternalStore<"light" | "dark">(
    subscribeToThemeChange,
    getThemeSnapshot,
    () => "light",
  );
  const scrollRef = useRef<HTMLDivElement>(null);
  const sendingRef = useRef(false);
  const chatRequest = useRef(0);

  const memoryById = useMemo(() => {
    const map = new Map<string, string>();
    for (const memory of memories) map.set(memory.id, memory.fact);
    return map;
  }, [memories]);

  const activeConversation = conversations.find((c) => c.id === activeId) ?? null;

  const refreshHistory = useCallback(() => {
    void fetch("/api/conversations")
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = (await res.json()) as { conversations: Conversation[] };
        setConversations(data.conversations ?? []);
        setHistoryState("ready");
      })
      .catch(() => setHistoryState("error"));
  }, []);

  const refreshMemories = useCallback(() => {
    void fetch("/api/memories")
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = (await res.json()) as { memories: Memory[] };
        setMemories(data.memories ?? []);
        setMemoryState("ready");
      })
      .catch(() => setMemoryState("error"));
  }, []);

  const loadSettings = useCallback(async (): Promise<AssistantSettings | null> => {
    try {
      const res = await fetch("/api/settings");
      if (!res.ok) return null;
      const data: unknown = await res.json();
      return (data as { settings: AssistantSettings }).settings;
    } catch {
      // Defaults stay in place.
      return null;
    }
  }, []);

  useEffect(() => {
    refreshHistory();
    refreshMemories();
    void loadSettings().then((next) => {
      if (next) setSettings(next);
    });
  }, [refreshHistory, refreshMemories, loadSettings]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending]);

  useEffect(() => {
    const color = getComputedStyle(document.documentElement).getPropertyValue("--leo-color-paper").trim();
    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
      meta.content = color;
    }
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("leo-theme", next);
    } catch {
      // Theme still applies for this visit.
    }
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  const selectConversation = useCallback(async (id: string | null) => {
    const request = ++chatRequest.current;
    setActiveId(id);
    setMessages([]);
    setErrorBanner(null);
    setKeyMissing(false);
    setRejectedMessage(null);
    setSidebarOpen(false);
    setChatState(id ? "loading" : "ready");
    if (!id) return;
    try {
      const res = await fetch(`/api/conversations/${encodeURIComponent(id)}`);
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { messages: Message[] };
      if (request !== chatRequest.current) return;
      setMessages(data.messages ?? []);
      setChatState("ready");
    } catch {
      if (request === chatRequest.current) setChatState("error");
    }
  }, []);

  useEffect(() => {
    const readChat = () => {
      if (sendingRef.current) return;
      void selectConversation(new URLSearchParams(window.location.search).get("chat"));
    };
    readChat();
    window.addEventListener("popstate", readChat);
    return () => window.removeEventListener("popstate", readChat);
  }, [selectConversation]);

  const openConversation = (id: string | null) => {
    if (sendingRef.current) return;
    setChatUrl(id, "push");
    void selectConversation(id);
  };

  const sendMessage = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean || sendingRef.current) return;
      sendingRef.current = true;
      setSending(true);
      setErrorBanner(null);
      setRejectedMessage(null);
      setKeyMissing(false);
      setToolStatus(null);

      const userTempId = `temp-user-${Date.now()}`;
      const userMessage: Message = {
        id: userTempId,
        conversationId: activeId ?? "",
        role: "user",
        content: clean,
        usedMemories: [],
        createdAt: Date.now(),
      };
      const pending: Message = {
        id: "pending",
        conversationId: activeId ?? "",
        role: "assistant",
        content: "",
        usedMemories: [],
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, userMessage, pending]);

      let displayedId = activeId;
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: clean, conversationId: activeId }),
        });
        if (!res.ok || !res.body) {
          let detail = "Couldn’t send your message. Check the connection and try again.";
          try {
            const data: unknown = await res.json();
            const parsed = data as { error?: string; message?: string };
            if (res.status === 400) detail = "Leo rejected the message. Shorten it and send it again.";
            if (parsed.error === "missing_key") setKeyMissing(true);
          } catch {
            // Keep the generic message.
          }
          setErrorBanner(detail);
          if (res.status === 429) {
            setErrorBanner("Leo is receiving too many requests. Wait a moment and try again.");
            setRejectedMessage(clean);
          }
          setMessages((prev) => prev.filter((m) => m.id !== userTempId && m.id !== "pending"));
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let doneConversationId: string | null = null;
        let finished = false;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let boundary = buffer.indexOf("\n\n");
          while (boundary !== -1) {
            const event = buffer.slice(0, boundary).trim();
            buffer = buffer.slice(boundary + 2);
            boundary = buffer.indexOf("\n\n");
            if (!event.startsWith("data:")) continue;
            const data = event.slice(5).trim();
            if (data === "[DONE]") continue;
            let parsed: ChatEvent;
            try {
              parsed = JSON.parse(data) as ChatEvent;
            } catch {
              continue;
            }
            if (parsed.type === "token" && parsed.text) {
              const token = parsed.text;
              setMessages((prev) =>
                prev.map((m) => (m.id === "pending" ? { ...m, content: m.content + token } : m)),
              );
            } else if (parsed.type === "tool" && parsed.name) {
              setToolStatus(TOOL_LABELS[parsed.name] ?? "Working…");
            } else if (parsed.type === "done") {
              finished = true;
              doneConversationId = parsed.conversationId ?? null;
              const finalId = parsed.messageId ?? `assistant-${Date.now()}`;
              const used = parsed.usedMemories ?? [];
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === "pending"
                    ? { ...m, id: finalId, usedMemories: used, conversationId: doneConversationId ?? m.conversationId }
                    : m,
                ),
              );
              setToolStatus(null);
            } else if (parsed.type === "error") {
              finished = true;
              if (parsed.message?.startsWith("The Groq API key")) {
                setKeyMissing(true);
              } else {
                setErrorBanner(
                  parsed.message?.startsWith("Groq's free tier")
                    ? "Groq is busy. Wait a moment before sending another message."
                    : "Leo couldn’t finish the reply. You can send another message below.",
                );
              }
              setMessages((prev) => prev.filter((m) => m.id !== "pending"));
              setToolStatus(null);
            }
          }
        }
        if (!finished) throw new Error("Reply ended early");
        if (doneConversationId && new URLSearchParams(window.location.search).get("chat") === activeId) {
          displayedId = doneConversationId;
          setChatUrl(doneConversationId, "replace");
          setActiveId(doneConversationId);
          setMessages((prev) =>
            prev.map((m) => (m.conversationId === "" ? { ...m, conversationId: doneConversationId as string } : m)),
          );
          refreshHistory();
        }
      } catch {
        setErrorBanner("The connection dropped. Check your connection before sending another message.");
        setMessages((prev) => prev.filter((m) => m.id !== "pending"));
        setToolStatus(null);
      } finally {
        sendingRef.current = false;
        setSending(false);
        const currentId = new URLSearchParams(window.location.search).get("chat");
        if (currentId !== displayedId) void selectConversation(currentId);
      }
    },
    [activeId, refreshHistory, selectConversation],
  );

  const deleteConversation = async (id: string) => {
    const conv = conversations.find((c) => c.id === id);
    if (!window.confirm(`Delete “${conv?.title ?? "this chat"}”? You can’t restore it after deleting it.`)) return;
    try {
      const res = await fetch(`/api/conversations/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      if (new URLSearchParams(window.location.search).get("chat") === id) openConversation(null);
      refreshHistory();
    } catch {
      setErrorBanner("Couldn’t delete this chat. Try again.");
    }
  };

  const exportConversation = () => {
    if (!activeId) return;
    const link = document.createElement("a");
    link.href = `/api/conversations/${activeId}/export`;
    link.click();
  };

  const addMemory = async (fact: string): Promise<string | null> => {
    try {
      const res = await fetch("/api/memories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fact }),
      });
      if (res.status === 409) return "That fact is already saved.";
      if (!res.ok) {
        const data: unknown = await res.json().catch(() => null);
        const parsed = data as { error?: string } | null;
        return parsed?.error ?? "Couldn’t save that fact.";
      }
      refreshMemories();
      return null;
    } catch {
      return "Couldn’t save that fact. Try again.";
    }
  };

  const deleteMemory = async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/memories/${id}`, { method: "DELETE" });
      if (!res.ok) return false;
      refreshMemories();
      return true;
    } catch {
      return false;
    }
  };

  const saveSettings = async (next: AssistantSettings) => {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });
    if (!res.ok) throw new Error("Save failed");
    setSettings(next);
  };

  const sidebar = (onClose?: () => void) => (
    <Sidebar
      conversations={conversations}
      activeId={activeId}
      assistantName={settings.assistantName}
      memoryCount={memories.length}
      theme={theme}
      sending={sending}
      loading={historyState === "loading"}
      loadError={historyState === "error"}
      onRetry={() => {
        setHistoryState("loading");
        refreshHistory();
      }}
      onClose={onClose}
      onSelect={openConversation}
      onNew={() => openConversation(null)}
      onOpenMemory={() => setMemoryOpen(true)}
      onOpenSettings={() => setSettingsOpen(true)}
      onToggleTheme={toggleTheme}
    />
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-paper">
      <aside className="hidden w-64 shrink-0 border-r border-line lg:block">{sidebar()}</aside>

      {sidebarOpen && (
        <Overlay className="sidebar-dialog lg:hidden" labelledBy="sidebar-title" onClose={() => setSidebarOpen(false)}>
          <h2 id="sidebar-title" className="sr-only">Chats</h2>
          {sidebar(() => setSidebarOpen(false))}
        </Overlay>
      )}

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-line px-3 py-2 sm:px-5">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open chats"
            className="icon-action lg:hidden"
          >
            <Menu size={18} />
          </button>
          <h1 className="min-w-0 flex-1 truncate text-[15px] font-semibold leading-6">
            {activeConversation?.title ?? (activeId ? "Chat" : "New chat")}
          </h1>
          {activeId && (
            <>
              <button
                type="button"
                onClick={exportConversation}
                aria-label="Export as Markdown"
                title="Export as Markdown"
                className="icon-action"
              >
                <Download size={17} />
              </button>
              <button
                type="button"
                onClick={() => void deleteConversation(activeId)}
                aria-label="Delete chat"
                title="Delete chat"
                disabled={sending}
                className="icon-action"
              >
                <Trash2 size={17} />
              </button>
            </>
          )}
        </header>

        {(keyMissing || errorBanner) && (
          <div className="mx-auto flex w-full max-w-3xl items-start gap-2 px-4 pt-3 sm:px-6">
            <div className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-4 py-3 text-sm leading-relaxed">
              <p role="alert" className="text-error">
                {keyMissing ? (
                  <>Add <code className="font-mono">GROQ_API_KEY</code> to your <code className="font-mono">.env</code> file and restart Leo. <a className="underline" href="https://console.groq.com/">Get a Groq key</a>.</>
                ) : errorBanner}
              </p>
              {!keyMissing && rejectedMessage && (
                <button type="button" className="font-medium text-accent" onClick={() => {
                  setErrorBanner(null);
                  void sendMessage(rejectedMessage);
                }}>Retry message</button>
              )}
            </div>
            <button type="button" className="icon-action" aria-label="Dismiss error" onClick={() => {
              setErrorBanner(null);
              setKeyMissing(false);
            }}><X size={17} /></button>
          </div>
        )}

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
          {chatState !== "ready" ? (
            <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
              {chatState === "loading" ? (
                <p role="status" className="text-sm text-muted">Loading chat…</p>
              ) : (
                <>
                  <p role="alert" className="text-sm text-error">Couldn’t load this chat.</p>
                  <button type="button" className="mt-2 text-sm font-medium text-accent" onClick={() => void selectConversation(activeId)}>Retry</button>
                </>
              )}
            </div>
          ) : messages.length === 0 ? (
            <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center px-5 py-7 text-center">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-2xl font-semibold text-accent">
                {settings.assistantName.charAt(0).toUpperCase()}
              </span>
              <h2 className="mt-5 max-w-full wrap-anywhere text-heading font-semibold tracking-tight">
                {settings.assistantName}
              </h2>
              <p className="mt-3 max-w-[48ch] text-reading leading-relaxed text-muted">
                Ask a question, look something up, or tell me what to remember.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void sendMessage(suggestion)}
                    disabled={sending}
                    className="rounded-full border border-line-strong bg-surface px-4 py-2 text-sm transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
              {memories.length > 0 && (
                <p className="mt-5 text-detail leading-5 text-faint tabular-nums">
                  {new Intl.NumberFormat("en").format(memories.length)} {memories.length === 1 ? "fact" : "facts"} saved
                </p>
              )}
            </div>
          ) : (
            <div className="transcript mx-auto max-w-3xl space-y-6 px-4 py-4 sm:space-y-8 sm:px-6 sm:py-8">
              {messages.map((message) => (
                <MessageItem
                  key={message.id}
                  message={message}
                  assistantName={settings.assistantName}
                  memoryById={memoryById}
                  streaming={message.id === "pending"}
                  toolStatus={message.id === "pending" ? toolStatus : null}
                />
              ))}
            </div>
          )}
        </div>

        <div className="mx-auto w-full max-w-3xl px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 sm:px-6">
          <Composer assistantName={settings.assistantName} sending={sending || chatState !== "ready"} onSend={(t) => void sendMessage(t)} />
          <p className="mt-2.5 text-center text-xs leading-4 text-faint">
            Check important facts in Leo’s replies.
          </p>
        </div>
      </main>

      <MemoryPanel
        open={memoryOpen}
        memories={memories}
        loadState={memoryState}
        onRetry={() => {
          setMemoryState("loading");
          refreshMemories();
        }}
        onClose={() => setMemoryOpen(false)}
        onAdd={addMemory}
        onDelete={deleteMemory}
      />
      {settingsOpen && (
        <SettingsModal
          open={settingsOpen}
          settings={settings}
          onClose={() => setSettingsOpen(false)}
          onSave={saveSettings}
        />
      )}
    </div>
  );
}
