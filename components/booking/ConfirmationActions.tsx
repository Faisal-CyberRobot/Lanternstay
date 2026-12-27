"use client";
import { useApp } from "@/components/layout/Providers";

export function CopyReference({ value }: { value: string }) {
  const { toast } = useApp();
  return (
    <button type="button" className="btn o no-print" onClick={async () => {
      try { await navigator.clipboard.writeText(value); toast("Reference copied"); }
      catch { toast(`Copy isn't available here. Your reference is ${value}`); }
    }}>Copy</button>
  );
}
export function PrintButton() {
  return <button type="button" className="btn o no-print" onClick={() => window.print()}>Print confirmation</button>;
}
