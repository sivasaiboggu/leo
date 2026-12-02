"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { ArrowUp, Download, PanelLeft, Trash2, X } from "lucide-react";
import { viewVariants, welcomeItemVariants, welcomePromptsVariants, welcomePromptVariants, welcomeVariants } from "@/lib/motion-variants";
import Sidebar from "@/components/Sidebar";
import MessageItem from "@/components/MessageItem";
import Composer from "@/components/Composer";
import DuskField from "@/components/DuskField";
import MemoryPanel from "@/components/MemoryPanel";
import Overlay from "@/components/Overlay";
import SettingsModal from "@/components/SettingsModal";

const LampStory = dynamic(() => import("@/components/LampStory"), { ssr: false });
import { DEFAULT_MODEL, isValidThemePreference, resolveThemePreference } from "@/lib/models";
import type { ThemePreference } from "@/lib/models";
import type { AttachmentInput } from "@/lib/attachments";
import type { AssistantSettings, Conversation, Memory, Message } from "@/lib/types";
import { isRateLimit, stoppedReply, type ChatEvent } from "@/lib/chat-events";

function getStoredThemePref(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const stored = window.localStorage.getItem("leo-theme");
    return isValidThemePreference(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

function applyThemePref(pref: ThemePreference): void {
  const prefersDark =
    typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", resolveThemePreference(pref, prefersDark) === "dark");
  try {
    window.localStorage.setItem("leo-theme", pref);
  } catch {
    // Theme still applies for this visit.
  }
}

const THEME_CYCLE: ThemePreference[] = ["light", "dark", "system"];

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
  "Look up the latest news for me",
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
  const [rejectedMessage, setRejectedMessage] = useState<{ text: string; attachments: AttachmentInput[] } | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [animatedId, setAnimatedId] = useState<string | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [settings, setSettings] = useState<AssistantSettings>({
    assistantName: "Leo",
    tone: "warm",
    model: DEFAULT_MODEL,
  });
  const [themePref, setThemePref] = useState<ThemePreference>(getStoredThemePref);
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
  const prevMessageCount = useRef(0);
  const sendingRef = useRef(false);
  const chatRequest = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const drawerSearchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeDrawer = (event: MediaQueryListEvent) => {
      if (event.matches) setSidebarOpen(false);
    };
    desktop.addEventListener("change", closeDrawer);
    return () => desktop.removeEventListener("change", closeDrawer);
  }, []);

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

  // Keep the latest message in view. Only when a transcript is on
  // screen: on the welcome view there is nothing to scroll to, and
  // scrolling there would shove the headline off the top while the
  // scroll story below is still loading in.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && messages.length > 0) el.scrollTop = el.scrollHeight;
  }, [messages, sending]);

  // Only the newest message animates in. The count check means a reply
  // that finishes streaming keeps its place without animating again.
  useEffect(() => {
    if (messages.length > prevMessageCount.current) {
      setAnimatedId(messages[messages.length - 1]?.id ?? null);
    }
    prevMessageCount.current = messages.length;
  }, [messages]);

  useEffect(() => {
    const color = getComputedStyle(document.documentElement).getPropertyValue("--leo-color-paper").trim();
    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
      meta.content = color;
    }
  }, [theme]);

  // Keep the <html> class in step with the stored preference, and follow
  // the OS while the preference is "system".
  useEffect(() => {
    applyThemePref(themePref);
    if (themePref !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyThemePref("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [themePref]);

  const changeThemePref = (pref: ThemePreference) => setThemePref(pref);

  const cycleTheme = () => {
    const next = THEME_CYCLE[(THEME_CYCLE.indexOf(themePref) + 1) % THEME_CYCLE.length];
    setThemePref(next);
  };

  const focusSearch = useCallback(() => {
    if (window.innerWidth < 1024) {
      setSidebarOpen(true);
      setTimeout(() => drawerSearchRef.current?.focus(), 60);
      return;
    }
    searchRef.current?.focus();
  }, []);

  const newChat = useCallback(() => {
    if (sendingRef.current) return;
    setChatUrl(null, "push");
    setActiveId(null);
    setMessages([]);
    setErrorBanner(null);
    setKeyMissing(false);
    setRejectedMessage(null);
    setSidebarOpen(false);
  }, []);

  // Ctrl/Cmd+K focuses search, Ctrl/Cmd+Shift+O starts a new chat.
  // Ignored while typing in a field, except Escape which leaves it.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      const typing =
        !!target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if (e.key === "Escape" && typing) {
        target.blur();
        return;
      }
      if (typing || e.altKey) return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k" && !e.shiftKey) {
        e.preventDefault();
        focusSearch();
      } else if (mod && e.shiftKey && e.key.toLowerCase() === "o") {
        e.preventDefault();
        newChat();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [focusSearch, newChat]);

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
    async (text: string, attachments: AttachmentInput[] = []) => {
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
        attachments: attachments.map((a) => a.name),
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
      let savedConversation = false;
      const adoptConversation = (id?: string) => {
        if (!id || new URLSearchParams(window.location.search).get("chat") !== displayedId) return;
        if (!savedConversation) refreshHistory();
        savedConversation = true;
        if (id === displayedId) return;
        displayedId = id;
        setChatUrl(id, "replace");
        setActiveId(id);
        setMessages((prev) =>
          prev.map((m) => m.id === userTempId || m.id === "pending" ? { ...m, conversationId: id } : m),
        );
      };
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: clean, conversationId: activeId, attachments }),
          signal: controller.signal,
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
          if (isRateLimit(res.status)) {
            setErrorBanner("Leo is receiving too many requests. Wait a moment and try again.");
            setRejectedMessage({ text: clean, attachments });
          }
          setMessages((prev) => prev.filter((m) => m.id !== userTempId && m.id !== "pending"));
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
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
            adoptConversation(parsed.conversationId);
            if (parsed.type === "token" && parsed.text) {
              const token = parsed.text;
              setMessages((prev) =>
                prev.map((m) => (m.id === "pending" ? { ...m, content: m.content + token } : m)),
              );
            } else if (parsed.type === "tool" && parsed.name) {
              setToolStatus(TOOL_LABELS[parsed.name] ?? "Working…");
            } else if (parsed.type === "done" || parsed.type === "error") {
              finished = true;
              const finalId = parsed.messageId;
              const partial = parsed.type === "error";
              const used = parsed.usedMemories ?? [];
              setMessages((prev) =>
                prev.flatMap((m) => {
                  if (m.id !== "pending") return [m];
                  if (!finalId) return [];
                  return [{ ...m, id: finalId, usedMemories: used, content: partial ? stoppedReply(m.content) : m.content }];
                }),
              );
              setToolStatus(null);
              if (!partial) continue;
              if (parsed.message?.startsWith("The API key")) {
                setKeyMissing(true);
              } else {
                if (isRateLimit(parsed.status)) setRejectedMessage({ text: clean, attachments });
                setErrorBanner(
                  isRateLimit(parsed.status)
                    ? "Leo is busy right now. Wait a moment before sending another message."
                    : "Leo couldn’t finish the reply. You can send another message below.",
                );
              }
            }
          }
        }
        if (!finished) throw new Error("Reply ended early");
      } catch {
        if (!controller.signal.aborted) {
          setErrorBanner("The connection dropped. Check your connection before sending another message.");
        }
        setMessages((prev) => prev.flatMap((m) => {
          if (m.id !== "pending") return [m];
          if (!m.content.trim()) return [];
          return [{ ...m, id: `partial-${userTempId}`, content: stoppedReply(m.content) }];
        }));
        setToolStatus(null);
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        sendingRef.current = false;
        setSending(false);
        const currentId = new URLSearchParams(window.location.search).get("chat");
        if (savedConversation) refreshHistory();
        if (currentId !== displayedId) void selectConversation(currentId);
      }
    },
    [activeId, refreshHistory, selectConversation],
  );

  const stopReply = () => {
    abortRef.current?.abort();
  };

  const renameConversation = async (id: string, title: string) => {
    const res = await fetch(`/api/conversations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    if (!res.ok) throw new Error("Could not rename chat");
    const data = (await res.json()) as { conversation: Conversation };
    setConversations((prev) => prev.map((c) => (c.id === id ? data.conversation : c)));
  };

  const changeModel = async (model: AssistantSettings["model"]) => {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model }),
    });
    if (!res.ok) throw new Error("Could not save model");
    setSettings((current) => ({ ...current, model }));
  };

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
      themePref={themePref}
      searchRef={onClose ? drawerSearchRef : searchRef}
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
      onDelete={deleteConversation}
      onRename={renameConversation}
      onOpenMemory={() => setMemoryOpen(true)}
      onOpenSettings={() => setSettingsOpen(true)}
      onCycleTheme={cycleTheme}
    />
  );

  return (
    <MotionConfig reducedMotion="user">
    <div className="leo-shell">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60] focus:rounded-(--radius-small) focus:bg-accent focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-on-accent"
      >
        Skip to chat
      </a>
      <aside aria-label="Chats" className="hidden w-76 shrink-0 border-r border-line lg:block">{sidebar()}</aside>

      {sidebarOpen && (
        <Overlay className="sidebar-dialog lg:hidden" labelledBy="sidebar-title" onClose={() => setSidebarOpen(false)}>
          <h2 id="sidebar-title" className="sr-only">Chats</h2>
          {sidebar(() => setSidebarOpen(false))}
        </Overlay>
      )}

      <main id="main" className="flex min-w-0 flex-1 flex-col">
        <header className="chat-header">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open chats"
            className="icon-action lg:hidden"
          >
            <PanelLeft aria-hidden="true" size={16} />
          </button>
          <h1 className="flex min-w-0 flex-1 items-center gap-2 text-[15px] font-medium leading-6">
            <span aria-hidden="true" className="readout-dot shrink-0" />
            <span className="min-w-0 truncate" title={activeConversation?.title ?? "New chat"}>
              {activeConversation?.title ?? (activeId ? "Chat" : "New chat")}
            </span>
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
                <Download aria-hidden="true" size={16} />
              </button>
              <button
                type="button"
                onClick={() => void deleteConversation(activeId)}
                aria-label="Delete chat"
                title="Delete chat"
                disabled={sending}
                className="icon-action"
              >
                <Trash2 aria-hidden="true" size={16} />
              </button>
            </>
          )}
        </header>

        {(keyMissing || errorBanner) && (
          <div className="mx-auto flex w-full max-w-3xl items-start gap-2 px-4 pt-3 sm:px-6">
            <div className="min-w-0 flex-1 rounded-(--radius-control) border border-line bg-surface px-4 py-3 text-sm leading-[1.6]">
              <p role="alert" className="text-error">
                {keyMissing ? (
                  <>Add <code className="font-mono">GROQ_API_KEY</code> to your <code className="font-mono">.env</code> file and restart Leo. <a className="underline" href="https://console.groq.com/">Get a key</a>.</>
                ) : errorBanner}
              </p>
              {!keyMissing && rejectedMessage && (
                <button type="button" className="font-medium text-accent" onClick={() => {
                  setErrorBanner(null);
                  void sendMessage(rejectedMessage.text, rejectedMessage.attachments);
                }}>Retry message</button>
              )}
            </div>
            <button type="button" className="icon-action" aria-label="Dismiss error" onClick={() => {
              setErrorBanner(null);
              setKeyMissing(false);
            }}><X aria-hidden="true" size={16} /></button>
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
          ) : (
            <AnimatePresence mode="wait">
              {messages.length === 0 ? (
              <motion.div
                key="welcome"
                className="chat-measure-wide chat-welcome"
                variants={welcomeVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
              <div className="welcome-grid">
                <div className="welcome-copy-top">
                  <motion.p variants={welcomeItemVariants} className="readout">
                    <span aria-hidden="true" className="readout-dot" />
                    On this machine
                  </motion.p>
                  <motion.h2 variants={welcomeItemVariants} className="mt-4 wrap-anywhere text-display font-medium leading-[1.02] tracking-[-0.02em]">
                    The <em className="font-normal italic">lamp</em> is on.
                    <br />
                    What is on your mind?
                  </motion.h2>
                  <motion.div variants={welcomeItemVariants} aria-hidden="true" className="lamplight-rule mt-5 h-0.5 w-12 bg-accent">
                    <span className="lamplight-drift" />
                  </motion.div>
                  <motion.p variants={welcomeItemVariants} className="mt-5 max-w-[48ch] text-pretty text-reading leading-[1.6] text-muted">
                    Write to {settings.assistantName}, look something up, or share a fact to remember.
                  </motion.p>
                </div>
                <motion.div variants={welcomeItemVariants} className="dusk-window">
                  <DuskField />
                </motion.div>
                <div className="welcome-copy-bottom">
                  <motion.p variants={welcomeItemVariants} className="readout">
                    <span aria-hidden="true" className="readout-dot" />
                    Your chats stay on your machine
                  </motion.p>
                  <motion.div variants={welcomePromptsVariants} className="welcome-prompts">
                    <motion.button
                      key={SUGGESTIONS[0]}
                      type="button"
                      variants={welcomePromptVariants}
                      onClick={() => void sendMessage(SUGGESTIONS[0])}
                      disabled={sending}
                      className="welcome-prompt welcome-prompt-wide"
                    >
                      <span>{SUGGESTIONS[0]}</span>
                      <ArrowUp aria-hidden="true" size={16} />
                    </motion.button>
                    <div className="welcome-prompt-pair">
                      {SUGGESTIONS.slice(1).map((suggestion) => (
                        <motion.button
                          key={suggestion}
                          type="button"
                          variants={welcomePromptVariants}
                          onClick={() => void sendMessage(suggestion)}
                          disabled={sending}
                          className="welcome-prompt"
                        >
                          <span>{suggestion}</span>
                          <ArrowUp aria-hidden="true" size={16} />
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>
                </div>
              </div>
              <motion.p variants={welcomeItemVariants} className="mt-8 text-[0.8125rem] leading-[1.6] text-faint">
                <Link className="underline" href="/about">About Leo</Link>
              </motion.p>
              <LampStory scrollerRef={scrollRef} />
              </motion.div>
              ) : (
              <motion.div
                key={activeId ?? "new"}
                className="transcript chat-measure space-y-8 py-8 sm:space-y-12 sm:py-12"
                variants={viewVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
              {messages.map((message) => (
                <div key={message.id} className={message.id === animatedId ? "message-enter" : undefined}>
                  <MessageItem
                    message={message}
                    assistantName={settings.assistantName}
                    memoryById={memoryById}
                    streaming={message.id === "pending"}
                    toolStatus={message.id === "pending" ? toolStatus : null}
                  />
                </div>
              ))}
              </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>

        <div className="chat-measure composer-dock">
          <Composer
            assistantName={settings.assistantName}
            model={settings.model}
            onModelChange={changeModel}
            sending={sending}
            blocked={chatState !== "ready"}
            onSend={(t, a) => void sendMessage(t, a)}
            onStop={stopReply}
          />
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
          themePref={themePref}
          onClose={() => setSettingsOpen(false)}
          onSave={saveSettings}
          onThemeChange={changeThemePref}
        />
      )}
    </div>
    </MotionConfig>
  );
}
