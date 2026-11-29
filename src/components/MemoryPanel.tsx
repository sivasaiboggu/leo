"use client";

import { useState } from "react";
import Overlay from "./Overlay";
import { Brain, Plus, X } from "lucide-react";
import type { Memory } from "@/lib/types";

interface MemoryPanelProps {
  open: boolean;
  memories: Memory[];
  onClose: () => void;
  onAdd: (fact: string) => Promise<string | null>;
  onDelete: (id: string) => Promise<boolean>;
  loadState: "loading" | "ready" | "error";
  onRetry: () => void;
}

export default function MemoryPanel({ open, memories, onClose, onAdd, onDelete, loadState, onRetry }: MemoryPanelProps) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState(false);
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
    <Overlay className="memory-dialog" labelledBy="memory-title" onClose={onClose}>
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between px-5 pb-2 pt-5">
          <div>
            <h2 id="memory-title" className="flex items-center gap-2 text-base font-semibold leading-6">
              <Brain size={17} className="text-accent" />
              Memory
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-muted">
              Leo uses saved facts when they help answer your question.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close memory"
            className="icon-action"
          >
            <X size={18} />
          </button>
        </div>

        <form className="px-5 py-4" onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}>
          <label htmlFor="memory-fact" className="mb-2 block text-sm font-medium">Fact to remember</label>
          <div className="flex gap-2">
            <input
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setError(null);
              }}
              id="memory-fact"
              placeholder="I’m learning Spanish"
              aria-describedby={error ? "memory-error" : undefined}
              aria-invalid={error !== null}
              maxLength={500}
              className="min-w-0 flex-1 rounded-xl border border-line-strong bg-paper px-3 py-2.5 text-sm outline-none placeholder:text-faint focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
            <button
              type="submit"
              disabled={!draft.trim() || busy}
              className="action-primary flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2.5 text-sm font-medium text-on-accent transition-colors hover:bg-accent-strong disabled:opacity-40"
            >
              <Plus size={15} strokeWidth={2.5} />
              {busy ? "Saving…" : "Save fact"}
            </button>
          </div>
          {error && <p id="memory-error" role="alert" className="mt-2 text-detail text-error">{error}</p>}
        </form>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {deleteError && <p role="alert" className="mb-2 text-detail text-error">Couldn’t forget this fact. Try again.</p>}
          {loadState === "loading" ? (
            <p role="status" className="text-detail text-muted">Loading facts…</p>
          ) : loadState === "error" ? (
            <>
              <p role="alert" className="text-detail text-error">Couldn’t load saved facts.</p>
              <button type="button" className="text-sm font-medium text-accent" onClick={onRetry}>Retry</button>
            </>
          ) : memories.length === 0 ? (
            <p className="pt-2 text-sm leading-6 text-faint">
              No saved facts yet. Add something you’d like Leo to remember.
            </p>
          ) : (
            <ul className="space-y-2">
              {memories.map((memory) => (
                <li
                  key={memory.id}
                  className="flex items-center gap-2 rounded-xl bg-raised pl-3.5 pr-1 py-1"
                >
                  <span className="min-w-0 flex-1 wrap-anywhere text-sm leading-6">{memory.fact}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      setDeleteError(false);
                      if (!(await onDelete(memory.id))) setDeleteError(true);
                    }}
                    aria-label={`Forget “${memory.fact}”`}
                    className="icon-action"
                  >
                    <X size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="border-t border-line px-5 py-3 text-xs leading-5 text-faint">
          Leo stores these facts on this device.
        </p>
      </div>
    </Overlay>
  );
}
