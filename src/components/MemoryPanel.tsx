"use client";

import { useState } from "react";
import Overlay from "./Overlay";
import { Plus, X } from "lucide-react";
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
        <div className="flex items-start justify-between px-6 pb-4 pt-6">
          <div>
            <p className="readout">What Leo keeps</p>
            <h2 id="memory-title" className="mt-2 text-2xl font-medium">
              Memory
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-muted">
              Leo remembers what you tell it, and uses it when it helps answer.
            </p>
            <p className="mt-1.5 text-xs leading-4 text-faint tabular-nums">
              {new Intl.NumberFormat("en").format(memories.length)} {memories.length === 1 ? "fact" : "facts"} saved
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close memory"
            className="icon-action"
          >
            <X aria-hidden="true" size={16} />
          </button>
        </div>

        <form className="px-6 py-4" onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}>
          <label htmlFor="memory-fact" className="mb-2 block text-xs leading-5 text-muted">Fact to remember</label>
          <div className="flex flex-wrap gap-2">
            <input
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setError(null);
              }}
              id="memory-fact"
              placeholder="I like hiking"
              aria-describedby={error ? "memory-error" : undefined}
              aria-invalid={error !== null}
              maxLength={500}
              name="memory-fact"
              autoComplete="off"
              className="min-w-32 flex-1 rounded-(--radius-control) border border-line-strong bg-paper px-4 py-3 text-sm placeholder:text-faint focus:border-accent"
            />
            <button
              type="submit"
              disabled={!draft.trim() || busy}
              className="action-primary flex items-center gap-1.5 rounded-(--radius-pill) bg-accent px-5 py-3 text-sm font-medium text-on-accent transition-colors hover:bg-accent-strong disabled:bg-raised disabled:text-muted"
            >
              <Plus aria-hidden="true" size={16} />
              {busy ? "Saving…" : "Save fact"}
            </button>
          </div>
          {error && <p id="memory-error" role="alert" className="mt-2 text-detail text-error">{error}</p>}
        </form>

        <div className="flex-1 overflow-y-auto px-6 py-5">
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
            <ul className="space-y-0 divide-y divide-line">
              {memories.map((memory, i) => (
                <li
                  key={memory.id}
                  className="flex items-center gap-3 py-3 first:pt-0"
                >
                  <span aria-hidden="true" className="w-6 shrink-0 text-xs leading-4 text-faint tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1 wrap-anywhere text-sm leading-[1.6]">{memory.fact}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      setDeleteError(false);
                      if (!window.confirm(`Forget “${memory.fact}”? You can save it again later.`)) return;
                      if (!(await onDelete(memory.id))) setDeleteError(true);
                    }}
                    aria-label={`Forget “${memory.fact}”`}
                    className="icon-action"
                  >
                    <X aria-hidden="true" size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="border-t border-line px-6 py-4 text-xs leading-5 text-faint">
          Leo stores these facts on this device.
        </p>
      </div>
    </Overlay>
  );
}
