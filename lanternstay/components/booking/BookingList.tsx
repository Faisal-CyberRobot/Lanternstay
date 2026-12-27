"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type KeyboardEvent } from "react";
import { useApp } from "@/components/layout/Providers";
import { Dialog } from "@/components/ui/Dialog";
import { api, ApiError } from "@/lib/client";
import { formatDate, nightsBetween } from "@/lib/dates";
import { usd } from "@/lib/money";

export type Item = {
  reference: string; hotelName: string; city: string; image: string; checkIn: string; checkOut: string; room: string; totalCents: number;
  group: "Upcoming" | "Past" | "Cancelled"; canCancel: boolean; cancelBy: string | null;
};
const GROUPS = ["Upcoming", "Past", "Cancelled"] as const;

export function BookingList({ items }: { items: Item[] }) {
  const router = useRouter();
  const { toast } = useApp();
  const [tab, setTab] = useState<Item["group"]>("Upcoming");
  const [asking, setAsking] = useState<Item | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const shown = items.filter((i) => i.group === tab).sort((a, b) => (tab === "Upcoming" ? a.checkIn.localeCompare(b.checkIn) : b.checkIn.localeCompare(a.checkIn)));

  function arrows(e: KeyboardEvent) {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    const next = GROUPS[(GROUPS.indexOf(tab) + d + 3) % 3];
    setTab(next); document.getElementById(`tab-${next}`)?.focus();
  }
  async function cancel() {
    setBusy(true); setError("");
    try {
      await api("POST", `/api/bookings/${asking!.reference}/cancel`);
      setAsking(null); toast("Booking cancelled"); router.refresh();
    } catch (e) { setError((e as ApiError).message); }
    finally { setBusy(false); }
  }

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Bookings" onKeyDown={arrows}>
        {GROUPS.map((g) => (
          <button key={g} type="button" role="tab" id={`tab-${g}`} aria-selected={tab === g} aria-controls="panel" tabIndex={tab === g ? 0 : -1} onClick={() => setTab(g)}>
            {g} ({items.filter((i) => i.group === g).length})
          </button>
        ))}
      </div>
      <div id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="col">
        {!shown.length && (
          <div className="empty">
            <div><h2 className="h22">No {tab.toLowerCase()} stays</h2><p className="mu">{tab === "Upcoming" ? "Bookings appear here as soon as they are confirmed." : tab === "Past" ? "Stays move here after check-out." : "Cancelled bookings appear here."}</p></div>
            {tab === "Upcoming" && <Link className="btn" href="/search">Search hotels</Link>}
          </div>
        )}
        {shown.map((b) => (
          <article key={b.reference} className="card bk" aria-label={`${b.hotelName}, ${b.reference}`}>
            <div className="ph"><img className="cover" src={b.image} alt="" /></div>
            <div className="col t4">
              <span className={`pill ${b.group === "Cancelled" ? "er" : "ok"}`}>{b.group === "Cancelled" ? "Cancelled" : b.group === "Past" ? "Completed" : "Confirmed"}</span>
              <h2 className="h22">{b.hotelName}, {b.city}</h2>
              <p>{formatDate(b.checkIn, "short")} to {formatDate(b.checkOut, "short")}, {nightsBetween(b.checkIn, b.checkOut)} nights</p>
              <p className="mu sm">{b.reference}, {b.room}</p>
              {b.group === "Upcoming" && <p className="mu sm">{b.canCancel ? `Free cancellation until ${formatDate(b.cancelBy!, "short")}` : b.cancelBy ? "The free cancellation period has ended" : "Non-refundable"}</p>}
            </div>
            <div className="act col t8">
              <span className="b" style={{ fontSize: 20 }}>{usd(b.totalCents)}</span>
              <Link className="btn o" href={`/booking/confirmation/${b.reference}`}>View details</Link>
              {b.canCancel && <button type="button" className="btn r" onClick={() => { setError(""); setAsking(b); }}>Cancel booking</button>}
            </div>
          </article>
        ))}
      </div>
      <Dialog open={!!asking} title="Cancel this booking?" onClose={() => setAsking(null)}>
        {asking && (
          <>
            <p>{asking.hotelName}, {formatDate(asking.checkIn, "short")} to {formatDate(asking.checkOut, "short")}. You will get the full {usd(asking.totalCents)} back (simulated).</p>
            {error && <div className="note er" role="alert">{error}</div>}
            <div className="row wr">
              <button type="button" className="btn r" onClick={cancel} disabled={busy}>{busy ? "Cancelling" : "Cancel booking"}</button>
              <button type="button" className="btn o" onClick={() => setAsking(null)}>Keep booking</button>
            </div>
          </>
        )}
      </Dialog>
    </>
  );
}
