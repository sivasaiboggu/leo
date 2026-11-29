"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Download, Menu, Trash2, X } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import MessageItem from "@/components/MessageItem";
import Composer from "@/components/Composer";
import MemoryPanel from "@/components/MemoryPanel";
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

export default function Home() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [settings, setSettings] = useState<AssistantSettings>({ assistantName: "Leo", tone: "warm" });
  const [sending, setSending] = useState(false);
  const [toolStatus, setToolStatus] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [keyMissing, setKeyMissing] = useState(false);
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

  const memoryById = useMemo(() => {
    const map = new Map<string, string>();
    for (const memory of memories) map.set(memory.id, memory.fact);
    return map;
  }, [memories]);

  const activeConversation = conversations.find((c) => c.id === activeId) ?? null;

  const loadConversations = useCallback(async (): Promise<Conversation[]> => {
    try {
      const res = await fetch("/api/conversations");
      if (!res.ok) return [];
      const data: unknown = await res.json();
      return (data as { conversations: Conversation[] }).conversations ?? [];
    } catch {
      // Sidebar stays as it is; the next load retries.
      return [];
    }
  }, []);

  const loadMemories = useCallback(async (): Promise<Memory[]> => {
    try {
      const res = await fetch("/api/memories");
      if (!res.ok) return [];
      const data: unknown = await res.json();
      return (data as { memories: Memory[] }).memories ?? [];
    } catch {
      // Memory panel stays as it is.
      return [];
    }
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
    void loadConversations().then(setConversations);
    void loadMemories().then(setMemories);
    void loadSettings().then((next) => {
      if (next) setSettings(next);
    });
  }, [loadConversations, loadMemories, loadSettings]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending]);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("leo-theme", next);
    } catch {
      // Theme still applies for this visit.
    }
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  const selectConversation = useCallback(async (id: string) => {
    setActiveId(id);
    setMessages([]);
    setErrorBanner(null);
    setSidebarOpen(false);
    try {
      const res = await fetch(`/api/conversations/${id}`);
      if (!res.ok) return;
      const data: unknown = await res.json();
      setMessages((data as { messages: Message[] }).messages ?? []);
    } catch {
      // Empty chat stays empty.
    }
  }, []);

  const newChat = () => {
    setActiveId(null);
    setMessages([]);
    setErrorBanner(null);
    setSidebarOpen(false);
  };

  const sendMessage = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean || sendingRef.current) return;
      sendingRef.current = true;
      setSending(true);
      setErrorBanner(null);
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

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: clean, conversationId: activeId }),
        });
        if (!res.ok || !res.body) {
          let detail = "Could not reach Leo. Try again.";
          try {
            const data: unknown = await res.json();
            const parsed = data as { error?: string; message?: string };
            if (parsed.message) detail = parsed.message;
            if (parsed.error === "missing_key") setKeyMissing(true);
          } catch {
            // Keep the generic message.
          }
          setErrorBanner(detail);
          setMessages((prev) => prev.filter((m) => m.id !== userTempId && m.id !== "pending"));
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let doneConversationId: string | null = null;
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
              setErrorBanner(parsed.message ?? "Something went wrong. Try again.");
              setMessages((prev) => prev.filter((m) => m.id !== "pending"));
              setToolStatus(null);
            }
          }
        }
        if (doneConversationId) {
          setActiveId(doneConversationId);
          setMessages((prev) =>
            prev.map((m) => (m.conversationId === "" ? { ...m, conversationId: doneConversationId as string } : m)),
          );
          void loadConversations().then(setConversations);
        }
      } catch {
        setErrorBanner("Could not reach Leo. Check the connection and try again.");
        setMessages((prev) => prev.filter((m) => m.id !== "pending"));
        setToolStatus(null);
      } finally {
        sendingRef.current = false;
        setSending(false);
      }
    },
    [activeId, loadConversations],
  );

  const deleteConversation = async (id: string) => {
    const conv = conversations.find((c) => c.id === id);
    if (!window.confirm(`Delete "${conv?.title ?? "this chat"}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/conversations/${id}`, { method: "DELETE" });
      if (!res.ok) return;
      if (activeId === id) {
        setActiveId(null);
        setMessages([]);
      }
      void loadConversations().then(setConversations);
    } catch {
      // The chat stays; deleting again retries.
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
        return parsed?.error ?? "Could not save that fact.";
      }
      void loadMemories().then(setMemories);
      return null;
    } catch {
      return "Could not save that fact. Try again.";
    }
  };

  const deleteMemory = async (id: string) => {
    try {
      const res = await fetch(`/api/memories/${id}`, { method: "DELETE" });
      if (res.ok) void loadMemories().then(setMemories);
    } catch {
      // The fact stays; deleting again retries.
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

  const sidebar = (
    <Sidebar
      conversations={conversations}
      activeId={activeId}
      assistantName={settings.assistantName}
      memoryCount={memories.length}
      theme={theme}
      onSelect={selectConversation}
      onNew={newChat}
      onDelete={deleteConversation}
      onOpenMemory={() => setMemoryOpen(true)}
      onOpenSettings={() => setSettingsOpen(true)}
      onToggleTheme={toggleTheme}
    />
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-paper">
      <aside className="hidden w-72 shrink-0 border-r border-line lg:block">{sidebar}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setSidebarOpen(false)}
            className="absolute inset-0 bg-ink/20"
          />
          <aside className="animate-message-in relative h-full w-72 max-w-[85vw] border-r border-line shadow-xl">
            {sidebar}
          </aside>
        </div>
      )}

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-line bg-paper px-3 py-3 sm:px-5">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            className="rounded-lg p-2 text-muted transition-colors hover:bg-raised hover:text-ink lg:hidden"
          >
            <Menu size={18} />
          </button>
          <h1 className="min-w-0 flex-1 truncate text-[15px] font-semibold leading-6">
            {activeConversation?.title ?? "New chat"}
          </h1>
          {activeId && (
            <>
              <button
                type="button"
                onClick={exportConversation}
                aria-label="Export conversation as Markdown"
                title="Export as Markdown"
                className="rounded-lg p-2 text-muted transition-colors hover:bg-raised hover:text-ink"
              >
                <Download size={17} />
              </button>
              <button
                type="button"
                onClick={() => void deleteConversation(activeId)}
                aria-label="Delete conversation"
                title="Delete conversation"
                className="rounded-lg p-2 text-muted transition-colors hover:bg-raised hover:text-ink"
              >
                <Trash2 size={17} />
              </button>
            </>
          )}
        </header>

        {keyMissing && (
          <div className="border-b border-line bg-accent-soft px-4 py-3 text-sm leading-6 text-ink sm:px-6">
            Chat needs a Groq API key. Add <code className="font-mono text-[13px]">GROQ_API_KEY</code>{" "}
            to your <code className="font-mono text-[13px]">.env</code> file and restart Leo. A free key
            takes a minute at console.groq.com.
            <button
              type="button"
              onClick={() => setKeyMissing(false)}
              aria-label="Dismiss"
              className="float-right rounded p-0.5 text-muted hover:text-ink"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {errorBanner && !keyMissing && (
          <div className="border-b border-line bg-raised px-4 py-3 text-sm leading-6 text-ink sm:px-6">
            {errorBanner}
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              aria-label="Dismiss"
              className="float-right rounded p-0.5 text-muted hover:text-ink"
            >
              <X size={15} />
            </button>
          </div>
        )}

        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center px-5 py-10 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-2xl font-semibold text-on-accent">
                {settings.assistantName.charAt(0).toUpperCase()}
              </span>
              <h2 className="mt-5 text-3xl font-semibold leading-10 tracking-tight">
                {settings.assistantName}
              </h2>
              <p className="mt-2 max-w-md text-[15px] leading-7 text-muted">
                Ask me anything, or teach me something about you and I will remember it next
                time. If a question needs the web, I will look it up.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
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
                <p className="mt-6 text-[13px] leading-5 text-faint">
                  Remembering {memories.length} {memories.length === 1 ? "fact" : "facts"} about you.
                </p>
              )}
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6">
              {messages.map((message) => (
                <MessageItem
                  key={message.id}
                  message={message}
                  assistantName={settings.assistantName}
                  memoryById={memoryById}
                  streaming={message.id === "pending"}
                />
              ))}
              {toolStatus && (
                <p className="pl-10 text-[13px] leading-5 text-muted">
                  <span className="mr-1.5 inline-block h-2 w-2 animate-pulse rounded-full bg-accent align-middle" />
                  {toolStatus}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mx-auto w-full max-w-3xl px-4 pb-3 pt-2 sm:px-6">
          <Composer assistantName={settings.assistantName} sending={sending} onSend={(t) => void sendMessage(t)} />
          <p className="mt-2.5 text-center text-xs leading-4 text-faint">
            Leo runs on Groq&apos;s free tier and can be wrong, so check important facts.
          </p>
        </div>
      </main>

      <MemoryPanel
        open={memoryOpen}
        memories={memories}
        onClose={() => setMemoryOpen(false)}
        onAdd={addMemory}
        onDelete={(id) => void deleteMemory(id)}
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
