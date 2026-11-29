"use client";

import { Brain, Moon, Plus, Settings, Sun, X } from "lucide-react";
import type { Conversation } from "@/lib/types";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  assistantName: string;
  memoryCount: number;
  theme: "light" | "dark";
  onSelect: (id: string) => void;
  onNew: () => void;
  loading: boolean;
  loadError: boolean;
  onRetry: () => void;
  onClose?: () => void;
  sending: boolean;
  onOpenMemory: () => void;
  onOpenSettings: () => void;
  onToggleTheme: () => void;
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

export default function Sidebar(props: SidebarProps) {
  return (
    <div className="flex h-full w-full flex-col bg-surface">
      <div className="flex items-center gap-2.5 px-4 pt-5">
        <span className="flex h-8 w-8 items-center justify-center shrink-0 rounded-full bg-accent-soft text-sm font-semibold text-accent">
          {props.assistantName.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold leading-5">{props.assistantName}</p>
        </div>
        {props.onClose && (
          <button type="button" className="icon-action ml-auto" aria-label="Close chats" onClick={props.onClose}>
            <X size={18} />
          </button>
        )}
      </div>

      <div className="px-3 pt-5">
        <button
          type="button"
          onClick={props.onNew}
          disabled={props.sending}
          className="action-primary flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2.5 text-sm font-medium text-on-accent transition-colors hover:bg-accent-strong disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Plus size={16} strokeWidth={2.5} />
          New chat
        </button>
      </div>

      <nav aria-label="Chat history" className="mt-6 min-h-0 flex-1 overflow-y-auto px-3 pb-2">
        {props.loading ? (
          <p role="status" className="px-2 text-detail text-muted">Loading chats…</p>
        ) : props.loadError ? (
          <div className="px-2 text-detail">
            <p role="alert" className="text-error">Couldn’t load chats.</p>
            <button type="button" onClick={props.onRetry} className="font-medium text-accent">Retry</button>
          </div>
        ) : props.conversations.length === 0 ? (
          <p className="px-2 pt-2 text-[13px] leading-5 text-faint">
            Your chats will appear here.
          </p>
        ) : (
          <ul className="chat-history space-y-0.5">
            {props.conversations.map((conv) => (
              <li key={conv.id}>
                <button
                  type="button"
                  onClick={() => props.onSelect(conv.id)}
                  aria-current={props.activeId === conv.id ? "true" : undefined}
                  disabled={props.sending}
                  className={`w-full rounded-lg px-3 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    props.activeId === conv.id ? "bg-accent-soft text-accent" : "hover:bg-raised/70"
                  }`}
                >
                  <span className="block truncate text-sm font-medium leading-5">{conv.title}</span>
                  <time dateTime={new Date(conv.updatedAt).toISOString()} className="mt-0.5 block text-xs leading-4 text-faint tabular-nums">
                    {formatRelativeTime(conv.updatedAt)}
                  </time>
                </button>
              </li>
            ))}
          </ul>
        )}
      </nav>

      <div className="px-3 pb-3 pt-5">
        <button
          type="button"
          onClick={props.onOpenMemory}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink transition-colors hover:bg-raised focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Brain size={16} className="text-muted" />
          Memory
          <span className="ml-auto rounded-full bg-raised px-2 py-0.5 text-xs font-medium tabular-nums text-muted">
            {new Intl.NumberFormat("en").format(props.memoryCount)}
          </span>
        </button>
        <button
          type="button"
          onClick={props.onOpenSettings}
          className="mt-0.5 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink transition-colors hover:bg-raised focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Settings size={16} className="text-muted" />
          Settings
        </button>
        <button
          type="button"
          onClick={props.onToggleTheme}
          className="mt-0.5 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink transition-colors hover:bg-raised focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {props.theme === "dark" ? (
            <Sun size={16} className="text-muted" />
          ) : (
            <Moon size={16} className="text-muted" />
          )}
          {props.theme === "dark" ? "Use light mode" : "Use dark mode"}
        </button>
        <p className="px-2.5 pt-2 text-[11px] leading-4 text-faint">
          Leo stores your chats on this device.
        </p>
      </div>
    </div>
  );
}
