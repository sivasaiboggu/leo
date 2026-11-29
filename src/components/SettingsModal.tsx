"use client";

import { useState } from "react";
import Overlay from "./Overlay";
import { X } from "lucide-react";
import type { AssistantSettings, Tone } from "@/lib/types";

const TONE_OPTIONS: { value: Tone; label: string; description: string }[] = [
  { value: "warm", label: "Warm", description: "Friendly with room for humor." },
  { value: "balanced", label: "Balanced", description: "Friendly and direct." },
  { value: "concise", label: "Concise", description: "Brief when a short answer is enough." },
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
  const [nameError, setNameError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const save = async () => {
    const cleanName = name.trim();
    if (!cleanName) {
      setNameError("Give your assistant a name.");
      return;
    }
    if (cleanName.length > 40) {
      setNameError("Keep the name to 40 characters or fewer.");
      return;
    }
    setBusy(true);
    setNameError(null);
    setSaveError(false);
    try {
      await onSave({ assistantName: cleanName, tone });
      onClose();
    } catch {
      setSaveError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay className="settings-dialog" labelledBy="settings-title" onClose={onClose}>
      <form className="p-5 sm:p-7" onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void save();
      }}>
        <div className="flex items-start justify-between">
          <div>
            <h2 id="settings-title" className="text-lg font-semibold leading-7">Settings</h2>
            <p className="mt-0.5 text-[13px] leading-5 text-muted">
              Changes apply from the next reply.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="icon-action"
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
          onChange={(event) => {
            setName(event.target.value);
            setNameError(null);
          }}
          maxLength={40}
          aria-invalid={nameError !== null}
          aria-describedby={nameError ? "settings-name-error" : undefined}
          className="mt-1.5 w-full rounded-xl border border-line-strong bg-paper px-3 py-2.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />

        {nameError && <p id="settings-name-error" role="alert" className="mt-2 text-detail text-error">{nameError}</p>}

        <fieldset className="mt-5 space-y-2">
          <legend className="mb-1.5 text-sm font-medium">Tone</legend>
          {TONE_OPTIONS.map((option) => (
            <label
              key={option.value}
              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                tone === option.value ? "border-accent bg-accent-soft" : "border-line hover:border-line-strong"
              }`}
            >
              <input
                type="radio"
                name="tone"
                value={option.value}
                checked={tone === option.value}
                onChange={() => setTone(option.value)}
                className="size-4 shrink-0 accent-accent"
              />
              <span>
                <span className="block text-sm font-medium leading-5">{option.label}</span>
                <span className="mt-0.5 block text-[13px] leading-5 text-muted">
                  {option.description}
                </span>
              </span>
            </label>
          ))}
        </fieldset>

        {saveError && <p role="alert" className="mt-3 text-detail text-error">Couldn’t save settings. Try again.</p>}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-raised"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-on-accent transition-colors hover:bg-accent-strong disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save settings"}
          </button>
        </div>
      </form>
    </Overlay>
  );
}
