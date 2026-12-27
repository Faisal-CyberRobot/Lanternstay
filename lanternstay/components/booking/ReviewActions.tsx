"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/client";
import { usd } from "@/lib/money";

export function ReviewActions({ totalCents, quotedCents, soldOut, rooms, roomName }: { totalCents: number; quotedCents: number; soldOut: boolean; rooms: string; roomName: string }) {
  const router = useRouter();
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const changed = totalCents !== quotedCents;

  async function acceptPrice() {
    try { await api("PATCH", "/api/draft", { acceptTotalCents: totalCents }); router.refresh(); }
    catch (e) { setError(e as ApiError); }
  }
  async function next() {
    if (!accepted) { setError({ code: "TERMS", message: "Accept the terms to continue" }); document.getElementById("terms")?.focus(); return; }
    setBusy(true); setError(null);
    try {
      await api("POST", "/api/bookings", { acceptTerms: true, expectedTotalCents: totalCents });
      router.push("/booking/payment");
    } catch (e) {
      setError(e as ApiError); setBusy(false); router.refresh();
    }
  }

  if (soldOut || error?.code === "SOLD_OUT")
    return (
      <div className="col t8">
        <div className="note er" role="alert"><span><b>The last {roomName} for these dates was just booked.</b> Your guest details are saved. Pick another room to carry on.</span></div>
        <div><Link className="btn" href={rooms}>See available rooms</Link></div>
      </div>
    );
  return (
    <div className="col">
      {changed && (
        <div className="col t8">
          <div className="note wa" role="alert"><span><b>The price changed from {usd(quotedCents)} to {usd(totalCents)}.</b> Continue only if the new total works for you.</span></div>
          <div className="row wr"><button type="button" className="btn" onClick={acceptPrice}>Accept new price</button><Link className="btn o" href={rooms}>Choose another room</Link></div>
        </div>
      )}
      <label className="ck">
        <input id="terms" type="checkbox" checked={accepted} onChange={(e) => { setAccepted(e.target.checked); setError(null); }} aria-invalid={error?.code === "TERMS" || undefined} />
        <span>I accept the booking terms and the cancellation policy.</span>
      </label>
      {error && <div className="note er" role="alert">{error.message}</div>}
      <div className="row sp wr">
        <Link className="btn t" href="/booking/guest">Back to guest details</Link>
        {!changed && <button type="button" className="btn" onClick={next} disabled={busy}>{busy ? "Holding your room" : "Continue to payment"}</button>}
      </div>
    </div>
  );
}
