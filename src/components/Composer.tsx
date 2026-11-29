"use client";

import { useRef, useState } from "react";
import { ArrowUp } from "lucide-react";

interface ComposerProps {
  assistantName: string;
  sending: boolean;
  onSend: (text: string) => void;
}

export default function Composer({ assistantName, sending, onSend }: ComposerProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const resize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  };

  const submit = () => {
    const text = value.trim();
    if (!text || sending) return;
    onSend(text);
    setValue("");
    requestAnimationFrame(() => {
      if (textareaRef.current) textareaRef.current.style.height = "auto";
    });
  };

  return (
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
        className="block max-h-[200px] w-full resize-none rounded-xl bg-transparent px-3 py-2 text-reading leading-relaxed placeholder:text-faint"
      />
      <div className="flex items-center justify-end gap-3 pt-1">
        <p className="mr-auto hidden pl-3 text-xs text-faint sm:block">Shift + Enter adds a new line</p>
        <button
          type="submit"
          disabled={!value.trim() || sending}
          aria-label="Send message"
          className="action-primary flex min-w-11 gap-1.5 px-3.5 text-sm font-medium items-center justify-center rounded-full bg-accent text-on-accent transition-colors hover:bg-accent-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-40"
        >
          <ArrowUp size={16} />
          Send
        </button>
      </div>
    </form>
  );
}
