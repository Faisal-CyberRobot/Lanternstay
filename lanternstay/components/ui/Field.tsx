"use client";
import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

type Common = { label: string; error?: string; hint?: string; className?: string };

function Shell({ id, label, error, hint, className = "", children }: Common & { id: string; children: ReactNode }) {
  return (
    <div className={`f ${className}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <span className="err" id={`${id}-err`}>{error}</span>}
      {hint && <span className="mu sm" id={`${id}-hint`}>{hint}</span>}
    </div>
  );
}
const aria = (id: string, error?: string, hint?: string) => ({
  id, "aria-invalid": error ? true : undefined,
  "aria-describedby": [error && `${id}-err`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined,
});

export function Input({ label, error, hint, className, ...props }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return <Shell {...{ id, label, error, hint, className }}><input {...props} {...aria(id, error, hint)} /></Shell>;
}
export function Select({ label, error, hint, className, children, ...props }: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return <Shell {...{ id, label, error, hint, className }}><select {...props} {...aria(id, error, hint)}>{children}</select></Shell>;
}
export function Textarea({ label, error, hint, className, ...props }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return <Shell {...{ id, label, error, hint, className }}><textarea rows={3} {...props} {...aria(id, error, hint)} /></Shell>;
}
