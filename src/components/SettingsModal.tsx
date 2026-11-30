"use client";

import { useRef, useState } from "react";
import Overlay from "./Overlay";
import { X } from "lucide-react";
import { type ModelId, type ThemePreference } from "@/lib/models";
import type { AssistantSettings, Tone } from "@/lib/types";

const TONE_OPTIONS: { value: Tone; label: string; description: string }[] = [
  { value: "warm", label: "Warm", description: "Friendly with room for humor." },
  { value: "balanced", label: "Balanced", description: "Friendly and direct." },
  { value: "concise", label: "Concise", description: "Brief when a short answer is enough." },
];

const MODEL_OPTIONS: { value: ModelId; label: string; description: string }[] = [
  { value: "openai/gpt-oss-20b", label: "20b (default)", description: "Faster, and the free tier lasts longer." },
  {
    value: "openai/gpt-oss-120b",
    label: "120b",
    description: "Stronger answers on hard questions. Slower, and it uses up the free tier faster.",
  },
];

const THEME_OPTIONS: { value: ThemePreference; label: string; description: string }[] = [
  { value: "light", label: "Light", description: "Light paper, always." },
  { value: "dark", label: "Dark", description: "Dark paper, always." },
  { value: "system", label: "System", description: "Follows this device." },
];

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string; description: string }[];
  onChange: (value: T) => void;
}

function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  const selected = options.find((option) => option.value === value);
  return (
    <div className="mt-6">
      <p className="font-mono text-xs leading-5 text-muted">{label}</p>
      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={value === option.value}
            className={`rounded-full px-4 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              value === option.value
                ? "bg-accent text-on-accent"
                : "border border-line-strong text-ink hover:border-accent hover:text-accent"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
      {selected && (
        <p className="mt-2 text-[13px] leading-5 text-muted">{selected.description}</p>
      )}
    </div>
  );
}

interface SettingsModalProps {
  open: boolean;
  settings: AssistantSettings;
  themePref: ThemePreference;
  onClose: () => void;
  onSave: (settings: AssistantSettings) => Promise<void>;
  onThemeChange: (pref: ThemePreference) => void;
}

export default function SettingsModal({ open, settings, themePref, onClose, onSave, onThemeChange }: SettingsModalProps) {
  // The parent only mounts this modal while it is open, so the state
  // starts fresh from the saved settings on every open. Closing
  // discards an unsaved draft.
  const [name, setName] = useState(settings.assistantName);
  const [tone, setTone] = useState<Tone>(settings.tone);
  const [nameError, setNameError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [model, setModel] = useState<ModelId>(settings.model);
  const [busy, setBusy] = useState(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const save = async () => {
    const cleanName = name.trim();
    if (!cleanName) {
      setNameError("Give your assistant a name.");
      nameInputRef.current?.focus();
      return;
    }
    if (cleanName.length > 40) {
      setNameError("Keep the name to 40 characters or fewer.");
      nameInputRef.current?.focus();
      return;
    }
    setBusy(true);
    setNameError(null);
    setSaveError(false);
    try {
      await onSave({ assistantName: cleanName, tone, model });
      onClose();
    } catch {
      setSaveError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay className="settings-dialog" labelledBy="settings-title" onClose={onClose}>
      <form className="p-7" onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void save();
      }}>
        <div className="flex items-start justify-between">
          <div>
            <h2 id="settings-title" className="text-xl font-bold leading-7">Settings</h2>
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
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        <label htmlFor="assistant-name" className="mt-6 block font-mono text-xs leading-5 text-muted">
          Assistant name
        </label>
        <input
          ref={nameInputRef}
          id="assistant-name"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setNameError(null);
          }}
          maxLength={40}
          aria-invalid={nameError !== null}
          aria-describedby={nameError ? "settings-name-error" : undefined}
          name="assistant-name"
          autoComplete="off"
          className="mt-1.5 w-full rounded-full border border-line-strong bg-paper px-4 py-2.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />

        {nameError && <p id="settings-name-error" role="alert" className="mt-2 text-detail text-error">{nameError}</p>}

        <Segmented label="Tone" value={tone} options={TONE_OPTIONS} onChange={setTone} />

        <Segmented label="Model" value={model} options={MODEL_OPTIONS} onChange={setModel} />

        <Segmented label="Theme" value={themePref} options={THEME_OPTIONS} onChange={onThemeChange} />
        <p className="mt-1.5 text-[13px] leading-5 text-muted">
          Applies right away, saved on this device.
        </p>

        {saveError && <p role="alert" className="mt-3 text-detail text-error">Couldn’t save settings. Try again.</p>}

        <div className="mt-8 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-5 py-3 text-sm font-medium text-ink transition-colors hover:bg-raised"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-accent px-5 py-3 text-sm font-medium text-on-accent transition-colors hover:bg-accent-strong disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save settings"}
          </button>
        </div>
      </form>
    </Overlay>
  );
}
