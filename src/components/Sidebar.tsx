"use client";

import { Brain, Moon, Plus, Settings, Sun, Trash2 } from "lucide-react";
import type { Conversation } from "@/lib/types";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  assistantName: string;
  memoryCount: number;
  theme: "light" | "dark";
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onOpenMemory: () => void;
  onOpenSettings: () => void;
  onToggleTheme: () => void;
}

export function formatRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(timestamp));
}

export default function Sidebar(props: SidebarProps) {
  return (
    <div className="flex h-full w-full flex-col bg-surface">
      <div className="flex items-center gap-2.5 px-4 pb-2 pt-5">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-[15px] font-semibold text-on-accent">
          {props.assistantName.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold leading-5">{props.assistantName}</p>
          <p className="text-xs leading-4 text-muted">personal assistant</p>
        </div>
      </div>

      <div className="px-3 pt-3">
        <button
          type="button"
          onClick={props.onNew}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2.5 text-sm font-medium text-on-accent transition-colors hover:bg-accent-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Plus size={16} strokeWidth={2.5} />
          New chat
        </button>
      </div>

      <div className="mt-4 flex-1 overflow-y-auto px-3 pb-2">
        {props.conversations.length === 0 ? (
          <p className="px-2 pt-2 text-[13px] leading-5 text-faint">
            No chats yet. Start a new chat and it will appear here.
          </p>
        ) : (
          <ul className="space-y-0.5">
            {props.conversations.map((conv) => (
              <li key={conv.id} className="group relative">
                <button
                  type="button"
                  onClick={() => props.onSelect(conv.id)}
                  className={`w-full rounded-lg px-3 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    props.activeId === conv.id ? "bg-raised" : "hover:bg-raised/70"
                  }`}
                >
                  <span className="block truncate pr-5 text-sm font-medium leading-5">{conv.title}</span>
                  <span className="mt-0.5 block text-xs leading-4 text-faint">
                    {formatRelativeTime(conv.updatedAt)}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${conv.title}`}
                  onClick={() => props.onDelete(conv.id)}
                  className="absolute right-2 top-2.5 rounded-md p-1 text-faint opacity-0 transition-opacity hover:bg-surface hover:text-ink focus:opacity-100 group-hover:opacity-100"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-line px-3 py-3">
        <button
          type="button"
          onClick={props.onOpenMemory}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink transition-colors hover:bg-raised focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Brain size={16} className="text-muted" />
          Memory
          <span className="ml-auto rounded-full bg-raised px-2 py-0.5 text-xs font-medium text-muted">
            {props.memoryCount}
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
          {props.theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
        <p className="px-2.5 pt-2 text-[11px] leading-4 text-faint">
          Runs on Groq gpt-oss-20b, free tier. Your chats stay on this machine.
        </p>
      </div>
    </div>
  );
}
