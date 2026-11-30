"use client";

import { useRef, useState } from "react";
import { ArrowUp, ChevronDown, Mic, Paperclip, Square, X } from "lucide-react";
import { extractPdfText, MAX_ATTACHMENT_CHARS, MAX_ATTACHMENTS } from "@/lib/attachments";
import { GROQ_MODELS, isValidModel, modelLabel, type ModelId } from "@/lib/models";
import type { AttachmentInput } from "@/lib/attachments";

const TEXT_EXTENSIONS = [".txt", ".md", ".json", ".csv", ".ts", ".tsx", ".js", ".py"];
const MAX_FILE_BYTES = 2 * 1024 * 1024;

interface AttachedFile extends AttachmentInput {
  size: number;
  truncated: boolean;
}

interface ComposerProps {
  assistantName: string;
  model: ModelId;
  onModelChange: (model: ModelId) => Promise<void>;
  sending: boolean;
  blocked: boolean;
  onSend: (text: string, attachments: AttachmentInput[]) => void;
  onStop: () => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.round(bytes / 1024)} KB`;
}

export default function Composer({ assistantName, model, onModelChange, sending, blocked, onSend, onStop }: ComposerProps) {
  const [value, setValue] = useState("");
  const [files, setFiles] = useState<AttachedFile[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [readingFiles, setReadingFiles] = useState(false);
  const [savingModel, setSavingModel] = useState(false);
  const [modelError, setModelError] = useState(false);
  const [listening, setListening] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<unknown>(null);

  const resize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  };

  const submit = () => {
    const text = value.trim();
    if (!text || sending || blocked || readingFiles) return;
    onSend(
      text,
      files.map((f) => ({ name: f.name, text: f.text })),
    );
    setValue("");
    setFiles([]);
    setNote(null);
    requestAnimationFrame(() => {
      if (textareaRef.current) textareaRef.current.style.height = "auto";
    });
  };

  const addFiles = async (picked: FileList | null) => {
    if (!picked || picked.length === 0 || readingFiles) return;
    setReadingFiles(true);
    setNote(null);
    const notes: string[] = [];
    const next = [...files];
    for (const file of Array.from(picked)) {
      if (next.length >= MAX_ATTACHMENTS) {
        notes.push(`Only ${MAX_ATTACHMENTS} files can be attached at once.`);
        break;
      }
      if (file.size > MAX_FILE_BYTES) {
        notes.push(`${file.name} is over 2 MB, so it was skipped.`);
        continue;
      }
      const lower = file.name.toLowerCase();
      try {
        let text: string;
        if (lower.endsWith(".pdf")) {
          text = await extractPdfText(await file.arrayBuffer());
        } else if (TEXT_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
          text = await file.text();
        } else {
          notes.push(`${file.name} is not a supported file type.`);
          continue;
        }
        if (!text.trim()) {
          notes.push(`${file.name} has no readable text in it.`);
          continue;
        }
        const truncated = text.length > MAX_ATTACHMENT_CHARS;
        next.push({
          name: file.name,
          text: text.slice(0, MAX_ATTACHMENT_CHARS),
          size: file.size,
          truncated,
        });
        if (truncated) notes.push(`Only the first 20,000 characters of ${file.name} were kept.`);
      } catch {
        notes.push(`Could not read ${file.name}.`);
      }
    }
    setFiles(next);
    setReadingFiles(false);
    setNote(notes.length > 0 ? notes.join(" ") : null);
  };

  const selectModel = async (choice: string) => {
    if (!isValidModel(choice)) return;
    setSavingModel(true);
    setModelError(false);
    try {
      await onModelChange(choice);
    } catch {
      setModelError(true);
    } finally {
      setSavingModel(false);
    }
  };

  const startListening = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((event: { results: { transcript: string }[][] }) => void) | null;
        onend: (() => void) | null;
        onerror: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((event: { results: { transcript: string }[][] }) => void) | null;
        onend: (() => void) | null;
        onerror: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };
    const Recognition = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Recognition) {
      setNote("Voice input is not supported in this browser. Try Chrome.");
      return;
    }
    if (listening) {
      (recognitionRef.current as { stop: () => void } | null)?.stop();
      return;
    }
    const recognition = new Recognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ")
        .trim();
      if (transcript) {
        setValue((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
        requestAnimationFrame(resize);
      }
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };
    recognition.onerror = () => {
      setListening(false);
      recognitionRef.current = null;
      setNote("Voice input did not work here. Try typing your question instead.");
    };
    recognitionRef.current = recognition;
    setListening(true);
    setNote(null);
    try {
      recognition.start();
    } catch {
      setListening(false);
      recognitionRef.current = null;
      setNote("Voice input did not work here. Try typing your question instead.");
    }
  };

  return (
    <div>
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2 px-2 pb-2">
          {files.map((file) => (
            <span
              key={file.name}
              className="flex items-center gap-1.5 rounded-(--radius-control) bg-raised py-1 pl-3 pr-1.5 text-xs text-ink"
            >
              <span className="max-w-40 truncate font-medium">{file.name}</span>
              <span className="text-faint">{formatFileSize(file.size)}</span>
              <button
                type="button"
                onClick={() => setFiles((prev) => prev.filter((f) => f.name !== file.name))}
                aria-label={`Remove ${file.name}`}
                disabled={readingFiles}
                className="min-w-11 rounded-(--radius-control) p-2 text-muted hover:bg-surface hover:text-ink"
              >
                <X aria-hidden="true" size={13} />
              </button>
            </span>
          ))}
        </div>
      )}
      {readingFiles && <p role="status" className="px-3 pb-2 text-detail text-muted">Reading files…</p>}
      {listening && <p role="status" className="px-3 pb-2 text-detail text-accent">Listening…</p>}
      {note && <p role="status" className="px-3 pb-2 text-xs leading-4 text-muted">{note}</p>}
      <form className="composer border border-line-strong bg-surface p-2 focus-within:border-accent" aria-label="Compose a message" onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}>
        <textarea
          ref={textareaRef}
          value={value}
          rows={1}
          onChange={(e) => {
            setValue(e.target.value);
            resize();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={`Message ${assistantName}…`}
          aria-label="Message"
          name="message"
          autoComplete="off"
          className="block max-h-[200px] w-full resize-none bg-transparent px-4 py-2.5 text-reading leading-[1.6] placeholder:text-faint"
        />
        <div className="flex items-center gap-1 px-1">
          <div className="flex items-center gap-1">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".txt,.md,.json,.csv,.ts,.tsx,.js,.py,.pdf"
              className="hidden"
              aria-label="Attach files"
              onChange={(e) => {
                void addFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={readingFiles}
              aria-label="Attach files"
              title="Attach files"
              className="min-w-11 rounded-(--radius-control) p-2.5 text-muted transition-colors hover:bg-raised hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Paperclip aria-hidden="true" size={18} />
            </button>
            <button
              type="button"
              onClick={startListening}
              aria-label={listening ? "Stop dictation" : "Dictate with voice"}
              title={listening ? "Stop dictation" : "Dictate with voice"}
              className={`min-w-11 rounded-(--radius-control) p-2.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                listening ? "bg-accent-soft text-accent" : "text-muted hover:bg-raised hover:text-ink"
              }`}
            >
              <Mic aria-hidden="true" size={18} />
            </button>
          </div>
          <div className="model-field">
            <select
              aria-label="Model"
              name="model"
              value={model}
              disabled={savingModel}
              aria-describedby={modelError ? "model-error" : undefined}
              onChange={(event) => void selectModel(event.target.value)}
            >
              {GROQ_MODELS.map((choice) => <option key={choice} value={choice}>{modelLabel(choice)}</option>)}
            </select>
            <ChevronDown aria-hidden="true" size={14} />
          </div>
          <div className="ml-auto">
          {sending ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop reply"
              title="Stop reply"
              className="action-primary flex min-w-12 items-center justify-center gap-1.5 rounded-(--radius-control) bg-accent px-4 py-2.5 text-sm font-medium text-on-accent transition-colors hover:bg-accent-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Square aria-hidden="true" size={13} />
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!value.trim() || blocked || readingFiles}
              aria-label="Send message"
              className="action-primary flex min-w-12 gap-1.5 px-4 py-2.5 text-sm font-medium items-center justify-center rounded-(--radius-control) bg-accent text-on-accent transition-colors hover:bg-accent-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-40"
            >
              <ArrowUp aria-hidden="true" size={16} />
              Send
            </button>
          )}
          </div>
        </div>
        {savingModel && <p role="status" className="px-3 pb-1 pt-2 text-detail text-muted">Saving model…</p>}
        {modelError && <p id="model-error" role="alert" className="px-3 pb-1 pt-2 text-detail">Couldn’t change models. Select a model again to retry.</p>}
      </form>
    </div>
  );
}
