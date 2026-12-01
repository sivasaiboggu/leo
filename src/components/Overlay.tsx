"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

interface OverlayProps {
  children: ReactNode;
  className: string;
  labelledBy: string;
  onClose: () => void;
}

export default function Overlay({ children, className, labelledBy, onClose }: OverlayProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onCloseRef = useRef(onClose);

  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);

  // Closing mirrors opening: add the closing class so the panel slides
  // or fades out, then hand back to the parent once it has left.
  const requestClose = () => {
    if (closing) return;
    setClosing(true);
    closeTimer.current = setTimeout(() => onCloseRef.current(), 200);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      className={`overlay ${className}${closing ? " overlay-closing" : ""}`}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
          requestClose();
        }
      }}
    >
      {children}
    </dialog>
  );
}
