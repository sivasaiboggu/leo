"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { AssistantSettings, Tone } from "@/lib/types";

const TONE_OPTIONS: { value: Tone; label: string; description: string }[] = [
  { value: "warm", label: "Warm", description: "Warm and friendly, a little playful." },
  { value: "balanced", label: "Balanced", description: "Friendly and direct. No jokes, no small talk, straight to the point." },
  { value: "concise", label: "Concise", description: "Brief. One or two sentences when that is enough." },
];

interface SettingsModalProps {
  open: boolean;
  settings: AssistantSettings;
  onClose: () => void;
  onSave: (settings: AssistantSettings) => Promise<void>;
}

export default function SettingsModal({ open, settings, onClose, onSave }: SettingsModalProps) {
  // The parent only mounts this modal while it is open, so the state
  // starts fresh from the saved settings on every open. Closing
  // discards an unsaved draft.
  const [name, setName] = useState(settings.assistantName);
  const [tone, setTone] = useState<Tone>(settings.tone);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const save = async () => {
    const cleanName = name.trim();
    if (!cleanName) {
      setError("Give your assistant a name.");
      return;
    }
    if (cleanName.length > 40) {
      setError("Keep the name under 40 characters.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSave({ assistantName: cleanName, tone });
      onClose();
    } catch {
      setError("Could not save settings. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close settings"
        onClick={onClose}
        className="absolute inset-0 bg-ink/20"
      />
      <div className="animate-message-in relative w-full max-w-md rounded-2xl bg-surface p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold leading-7">Settings</h2>
            <p className="mt-0.5 text-[13px] leading-5 text-muted">
              Saved on this device. The name and tone change from the next reply.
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

        <label htmlFor="assistant-name" className="mt-5 block text-sm font-medium leading-6">
          Assistant name
        </label>
        <input
          id="assistant-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          className="mt-1.5 w-full rounded-xl border border-line-strong bg-paper px-3 py-2.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />

        <p className="mt-5 text-sm font-medium leading-6">Tone</p>
        <div className="mt-1.5 space-y-2">
          {TONE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setTone(option.value)}
              aria-pressed={tone === option.value}
              className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                tone === option.value
                  ? "border-accent bg-accent-soft"
                  : "border-line hover:border-line-strong"
              }`}
            >
              <span
                className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                  tone === option.value ? "bg-accent" : "bg-line-strong"
                }`}
              />
              <span>
                <span className="block text-sm font-medium leading-5">{option.label}</span>
                <span className="mt-0.5 block text-[13px] leading-5 text-muted">
                  {option.description}
                </span>
              </span>
            </button>
          ))}
        </div>

        {error && <p className="mt-3 text-[13px] text-red-700 dark:text-red-300">{error}</p>}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-raised"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-on-accent transition-colors hover:bg-accent-strong disabled:opacity-50"
          >
            Save settings
          </button>
        </div>
      </div>
    </div>
  );
}
