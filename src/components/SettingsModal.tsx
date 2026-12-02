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
  { value: "openai/gpt-oss-20b", label: "20b", description: "Faster, and the free tier lasts longer." },
  {
    value: "openai/gpt-oss-120b",
    label: "120b",
    description: "Stronger answers on hard questions. Slower, and it uses up the free tier faster.",
  },
];

const THEME_OPTIONS: { value: ThemePreference; label: string; description: string }[] = [
  { value: "light", label: "Light", description: "Always use the light theme." },
  { value: "dark", label: "Dark", description: "Always use the dark theme." },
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
    <fieldset className="mt-6 min-w-0">
      <legend className="text-detail font-medium">{label}</legend>
      <div className="preference-options mt-2">
        {options.map((option) => (
          <label key={option.value} className="preference-option">
            <input
              type="radio"
              className="sr-only"
              name={label.toLowerCase()}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
      {selected && <p className="mt-2 text-detail leading-5 text-muted">{selected.description}</p>}
    </fieldset>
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
      <form className="p-5 sm:p-7" onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void save();
      }}>
        <div className="flex items-start justify-between">
          <div>
            <p className="readout">Your assistant</p>
            <h2 id="settings-title" className="mt-2 text-2xl font-medium">Settings</h2>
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
            <X aria-hidden="true" size={16} />
          </button>
        </div>

        <label htmlFor="assistant-name" className="mt-6 block text-detail font-medium leading-5 text-muted">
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
          className="mt-1.5 w-full rounded-(--radius-control) border border-line-strong bg-paper px-4 py-3 text-sm focus:border-accent"
        />

        {nameError && <p id="settings-name-error" role="alert" className="mt-2 text-detail text-error">{nameError}</p>}

        <Segmented label="Tone" value={tone} options={TONE_OPTIONS} onChange={setTone} />

        <Segmented label="Model" value={model} options={MODEL_OPTIONS} onChange={setModel} />

        <Segmented label="Theme" value={themePref} options={THEME_OPTIONS} onChange={onThemeChange} />
        <p className="mt-1.5 text-[13px] leading-5 text-muted">
          Theme changes apply right away.
        </p>

        {saveError && <p role="alert" className="mt-3 text-detail text-error">Couldn’t save settings. Try again.</p>}

        <div className="mt-8 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-(--radius-pill) px-5 py-3 text-sm font-medium text-ink transition-colors hover:bg-raised"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-(--radius-pill) bg-accent px-5 py-3 text-sm font-medium text-on-accent transition-colors hover:bg-accent-strong disabled:bg-raised disabled:text-muted"
          >
            {busy ? "Saving…" : "Save settings"}
          </button>
        </div>
      </form>
    </Overlay>
  );
}
