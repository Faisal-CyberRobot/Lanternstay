"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";

/** Native modal dialog: the browser traps focus, closes on Escape and returns focus afterwards. */
export function Dialog({ open, title, onClose, children, wide }: { open: boolean; title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={`dlg ${wide ? "wide" : ""}`} aria-labelledby={titleId} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      {open && (
        <div className="col">
          <div className="row sp">
            <h2 className="h22" id={titleId}>{title}</h2>
            <button type="button" className="btn t" aria-label="Close" onClick={onClose} style={{ color: "var(--color-ink)", width: 48 }}><Icon name="x" /></button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
