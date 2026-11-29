"use client";

import { useState } from "react";
import { Brain, Plus, X } from "lucide-react";
import type { Memory } from "@/lib/types";

interface MemoryPanelProps {
  open: boolean;
  memories: Memory[];
  onClose: () => void;
  onAdd: (fact: string) => Promise<string | null>;
  onDelete: (id: string) => void;
}

export default function MemoryPanel({ open, memories, onClose, onAdd, onDelete }: MemoryPanelProps) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const submit = async () => {
    const fact = draft.trim();
    if (!fact || busy) return;
    setBusy(true);
    setError(null);
    const problem = await onAdd(fact);
    setBusy(false);
    if (problem) {
      setError(problem);
      return;
    }
    setDraft("");
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close memory panel"
        onClick={onClose}
        className="absolute inset-0 bg-ink/20"
      />
      <aside className="animate-message-in relative flex h-full w-[380px] max-w-full flex-col bg-surface shadow-xl">
        <div className="flex items-start justify-between border-b border-line px-5 pb-4 pt-5">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold leading-6">
              <Brain size={17} className="text-accent" />
              Memory
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-muted">
              Things Leo remembers about you. He uses them when they fit the question, and never
              lists them back unasked.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-raised hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        <div className="border-b border-line px-5 py-4">
          <div className="flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") submit();
              }}
              placeholder="Where you are from…"
              aria-label="New fact to remember"
              maxLength={500}
              className="min-w-0 flex-1 rounded-xl border border-line-strong bg-paper px-3 py-2.5 text-sm outline-none placeholder:text-faint focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
            <button
              type="button"
              onClick={submit}
              disabled={!draft.trim() || busy}
              className="flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2.5 text-sm font-medium text-on-accent transition-colors hover:bg-accent-strong disabled:opacity-40"
            >
              <Plus size={15} strokeWidth={2.5} />
              Remember
            </button>
          </div>
          {error && <p className="mt-2 text-[13px] text-red-700 dark:text-red-300">{error}</p>}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {memories.length === 0 ? (
            <p className="pt-2 text-sm leading-6 text-faint">
              Nothing saved yet. Add a fact, like where you are from or what you are working on,
              and Leo will recall it in later chats.
            </p>
          ) : (
            <ul className="space-y-2">
              {memories.map((memory) => (
                <li
                  key={memory.id}
                  className="group flex items-start gap-2 rounded-xl border border-line bg-paper px-3.5 py-3"
                >
                  <span className="min-w-0 flex-1 text-sm leading-6">{memory.fact}</span>
                  <button
                    type="button"
                    onClick={() => onDelete(memory.id)}
                    aria-label={`Forget: ${memory.fact}`}
                    className="rounded-md p-1 text-faint opacity-0 transition-opacity hover:bg-raised hover:text-ink focus:opacity-100 group-hover:opacity-100"
                  >
                    <X size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="border-t border-line px-5 py-3 text-xs leading-5 text-faint">
          Stored in a small database on this machine. Deleting a fact removes it from every future
          chat.
        </p>
      </aside>
    </div>
  );
}
