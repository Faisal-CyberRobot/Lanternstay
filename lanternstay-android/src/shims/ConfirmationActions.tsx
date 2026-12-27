import { useApp } from "@/components/layout/Providers";

export function CopyReference({ value }: { value: string }) {
  const { toast } = useApp();
  return (
    <button type="button" className="btn o" onClick={async () => {
      try { await navigator.clipboard.writeText(value); toast("Reference copied"); }
      catch { toast(`Copy isn't available here. Your reference is ${value}`); }
    }}>Copy</button>
  );
}
/** Android's web view can't print, so the app has no print button. */
export function PrintButton() { return null; }
