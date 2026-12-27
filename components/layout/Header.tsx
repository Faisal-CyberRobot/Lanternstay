"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { api } from "@/lib/client";
import { useApp } from "./Providers";

export function Header({ firstName }: { firstName: string | null }) {
  const [open, setOpen] = useState(false);
  const { openAuth, toast } = useApp();
  const router = useRouter();
  const path = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(path);
  if (seen !== path) { setSeen(path); setOpen(false); }
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away); document.addEventListener("keydown", away);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", away); };
  }, [open]);

  async function signOut() {
    setOpen(false);
    try { await api("POST", "/api/auth/logout"); } catch (e) { toast((e as Error).message); return; }
    toast("Signed out"); router.push("/"); router.refresh();
  }
  const account = firstName ? (
    <><Link href="/account">Profile</Link><button type="button" onClick={signOut}>Sign out</button></>
  ) : (
    <button type="button" onClick={() => { setOpen(false); openAuth(); }}>Sign in</button>
  );

  return (
    <header style={{ borderBottom: "1px solid var(--color-line)" }}>
      <div className="wrap row sp" style={{ minHeight: 72 }}>
        <Link href="/" className="row plain-link" style={{ gap: 10, minHeight: 44, font: "700 22px var(--font-display)" }}>
          <span aria-hidden="true" style={{ width: 20, height: 28, borderRadius: "10px 10px 5px 5px", background: "radial-gradient(circle at 50% 8px,#fff 0 3px,var(--color-primary) 3.6px)" }} />
          Lanternstay
        </Link>
        <div ref={box} className="row" style={{ position: "relative", gap: 28 }}>
          <nav aria-label="Main" className="row wide-only" style={{ gap: 28 }}>
            <Link href="/search" className="navlink">Hotels</Link>
            <Link href="/bookings" className="navlink">My bookings</Link>
          </nav>
          {firstName ? (
            <button type="button" className="btn o wide-only" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="user" />{firstName}<Icon name="down" size={16} /></button>
          ) : (
            <button type="button" className="btn o wide-only" onClick={() => openAuth()}>Sign in</button>
          )}
          <button type="button" className="btn t only-mobile" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)} style={{ color: "var(--color-ink)", width: 48 }}>
            <Icon name={open ? "x" : "menu"} size={24} />
          </button>
          {open && (
            <nav className="card menu" aria-label="Account">
              <Link href="/search" className="only-mobile">Hotels</Link>
              <Link href="/bookings">My bookings</Link>
              {account}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
