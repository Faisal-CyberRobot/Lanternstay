"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PriceLines } from "./Summary";
import { Icon } from "@/components/ui/Icon";
import { Select } from "@/components/ui/Field";
import { api, ApiError } from "@/lib/client";
import { formatDate, nightsBetween } from "@/lib/dates";
import { usd } from "@/lib/money";
import { quote } from "@/lib/pricing";

export type RoomView = {
  id: number; name: string; beds: string; sizeM2: number; capacity: number; image: string; basePriceCents: number; free: number;
  rates: { id: number; name: string; priceDeltaCents: number; breakfast: boolean; freeCancelBy: string | null }[];
};
type Props = {
  hotel: { slug: string; name: string; discountPct: number; taxBps: number };
  stay: { checkIn: string; checkOut: string; guests: number };
  rooms: RoomView[];
  initial: { roomTypeId: number; ratePlanId: number; quantity: number } | null;
};

export function RoomPicker({ hotel, stay, rooms, initial }: Props) {
  const router = useRouter();
  const need = (r: RoomView) => Math.ceil(stay.guests / r.capacity);
  // A saved choice may no longer fit: the party can have grown, or rooms can have sold.
  const [choice, setChoice] = useState(() => {
    const saved = rooms.find((r) => r.id === initial?.roomTypeId);
    if (!initial || !saved) return null;
    const min = need(saved), max = Math.min(saved.free, 4);
    return min > max ? null : { ...initial, quantity: Math.min(max, Math.max(min, initial.quantity)) };
  });
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const nights = nightsBetween(stay.checkIn, stay.checkOut);
  const price = (room: RoomView, deltaCents: number, quantity: number) =>
    quote({ baseCents: room.basePriceCents, deltaCents, discountPct: hotel.discountPct, taxBps: hotel.taxBps, nights, rooms: quantity });
  const room = rooms.find((r) => r.id === choice?.roomTypeId);
  const rate = room?.rates.find((r) => r.id === choice?.ratePlanId);
  const total = room && rate ? price(room, rate.priceDeltaCents, choice!.quantity) : null;

  async function next() {
    if (!choice || !total) { setProblem("Select a room rate to continue."); return; }
    setBusy(true); setProblem("");
    try {
      await api("PUT", "/api/draft", { hotelSlug: hotel.slug, ...stay, ...choice });
      router.push("/booking/guest");
    } catch (e) {
      setProblem((e as ApiError).message); setBusy(false); router.refresh();
    }
  }
  const action = <button type="button" className="btn full" onClick={next} disabled={busy}>{busy ? "Saving" : "Continue to guest details"}</button>;

  return (
    <>
      <div className="wrap split" style={{ paddingBlock: "32px 56px" }}>
        <div className="col t24">
          <div>
            <h1>Choose your room</h1>
            <p className="mu">{hotel.name}, {formatDate(stay.checkIn, "short")} to {formatDate(stay.checkOut, "short")}, {stay.guests} {stay.guests === 1 ? "guest" : "guests"}.</p>
          </div>
          {problem && <div className="note er" role="alert">{problem}</div>}
          {rooms.map((r) => {
            const min = need(r), max = Math.min(r.free, 4);
            const reason = r.free === 0 ? "Sold out for your dates" : min > max ? `Too small for ${stay.guests} guests with the rooms left` : "";
            return (
              <article key={r.id} className="card room" aria-label={r.name}>
                <div className="ph"><img className="cover" src={r.image} alt={`${r.name} room`} /></div>
                <div className="pad col">
                  <div className="col t8">
                    <div className="row sp wr"><h2 className="h22">{r.name}</h2>{r.free > 0 && r.free <= 2 && <span className="pill wa">{r.free} left for your dates</span>}</div>
                    <p className="mu sm">{r.beds}, {r.sizeM2} m², sleeps {r.capacity}{min > 1 && !reason ? `. Your party needs ${min} rooms.` : ""}</p>
                  </div>
                  {reason ? <span className="pill er">{reason}</span> : (
                    <div className="g2 stack">
                      {r.rates.map((rt) => {
                        const on = choice?.roomTypeId === r.id && choice.ratePlanId === rt.id;
                        return (
                          <div key={rt.id} className={`rate ${on ? "sel" : ""}`}>
                            <div className="row sp"><span className="b">{rt.name}</span>{on && <span className="row t4 sm b" style={{ color: "var(--color-primary)" }}><Icon name="check" size={16} />Selected</span>}</div>
                            <p className="sm mu" style={{ flex: 1 }}>{rt.freeCancelBy ? `Free cancellation until ${formatDate(rt.freeCancelBy, "short")}` : "Non-refundable"}{rt.breakfast ? ", breakfast included" : ", room only"}</p>
                            <p><span className="b" style={{ fontSize: 20 }}>{usd(price(r, rt.priceDeltaCents, 1).nightlyAfterDiscountCents)}</span> <span className="sm mu">a night</span></p>
                            {on ? (
                              <Select label="Rooms" value={choice.quantity} onChange={(e) => setChoice({ ...choice, quantity: Number(e.target.value) })}>
                                {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((n) => <option key={n} value={n}>{n} {n === 1 ? "room" : "rooms"}</option>)}
                              </Select>
                            ) : (
                              <button type="button" className="btn o" aria-label={`Select ${r.name}, ${rt.name} rate`} onClick={() => { setChoice({ roomTypeId: r.id, ratePlanId: rt.id, quantity: min }); setProblem(""); }}>Select</button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        <aside className="col below" aria-label="Price summary">
          <div className="card pad col" aria-live="polite">
            {total ? <><h3>{choice!.quantity} x {room!.name}</h3><p className="mu sm">{rate!.name} rate</p><PriceLines quote={total} /></> : <p className="mu">Select a rate to see your total.</p>}
          </div>
          {action}
        </aside>
      </div>
      {total && (
        <div className="bar"><div><div className="sm mu">Total, {nights} {nights === 1 ? "night" : "nights"}</div><div className="b" style={{ fontSize: 20 }}>{usd(total.totalCents)}</div></div><button type="button" className="btn" onClick={next} disabled={busy}>Continue</button></div>
      )}
    </>
  );
}
