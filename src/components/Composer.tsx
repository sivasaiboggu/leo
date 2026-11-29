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
    <div className="rounded-2xl border border-line-strong bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.04)] focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
      <textarea
        ref={textareaRef}
        value={value}
        rows={1}
        onChange={(e) => {
          setValue(e.target.value);
          resize();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder={`Message ${assistantName}…`}
        aria-label="Message"
        className="max-h-[200px] w-full resize-none bg-transparent px-4 pb-2 pt-3.5 text-[15px] leading-7 outline-none placeholder:text-faint"
      />
      <div className="flex items-center justify-between px-3 pb-2.5 pt-1">
        <p className="hidden text-xs text-faint sm:block">Enter to send, Shift + Enter for a new line</p>
        <span className="sm:hidden" />
        <button
          type="button"
          onClick={submit}
          disabled={!value.trim() || sending}
          aria-label="Send message"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-on-accent transition-colors hover:bg-accent-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-40"
        >
          <ArrowUp size={17} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
