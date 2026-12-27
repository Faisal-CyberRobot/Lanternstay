import { formatDate } from "@/lib/dates";
import { usd } from "@/lib/money";
import type { Quote } from "@/lib/pricing";

export type Stay = { hotelName: string; city: string; image?: string; checkIn: string; checkOut: string; roomName: string; rateName: string; guests: number; quote: Quote };

export function PriceLines({ quote: q }: { quote: Quote }) {
  return (
    <>
      <dl className="kv sm">
        <dt>{q.nights} {q.nights === 1 ? "night" : "nights"} x {usd(q.nightlyCents)}{q.rooms > 1 ? ` x ${q.rooms} rooms` : ""}</dt><dd>{usd(q.subtotalCents)}</dd>
        {q.discountCents > 0 && <><dt>Deal, {q.discountPct}% off</dt><dd style={{ color: "var(--color-ok)" }}>-{usd(q.discountCents)}</dd></>}
        <dt>City tax, {q.taxBps / 100}%</dt><dd>{usd(q.taxCents)}</dd>
      </dl>
      <div className="hr" />
      <div className="row sp"><span className="b">Total</span><span style={{ font: "650 24px var(--font-display)" }} data-testid="total">{usd(q.totalCents)}</span></div>
    </>
  );
}

export function SummaryBody({ stay }: { stay: Stay }) {
  return (
    <>
      <div><h3>{stay.hotelName}</h3><p className="mu sm">{stay.city}</p></div>
      <dl className="kv sm">
        <dt>Check-in</dt><dd>{formatDate(stay.checkIn, "short")}, from 15:00</dd>
        <dt>Check-out</dt><dd>{formatDate(stay.checkOut, "short")}, by 11:00</dd>
        <dt>Room</dt><dd>{stay.quote.rooms} x {stay.roomName}</dd>
        <dt>Rate</dt><dd>{stay.rateName}</dd>
        <dt>Guests</dt><dd>{stay.guests}</dd>
      </dl>
      <div className="hr" />
      <PriceLines quote={stay.quote} />
    </>
  );
}

/** Side column on desktop, a collapsible block above the form on small screens. */
export function Summary({ stay }: { stay: Stay }) {
  return (
    <aside aria-label="Your stay" style={{ order: 2 }}>
      <div className="card wide-only">
        {stay.image && <div style={{ height: 150 }}><img className="cover" src={stay.image} alt="" /></div>}
        <div className="pad col"><SummaryBody stay={stay} /></div>
      </div>
      <details className="card summary-mobile">
        <summary className="row sp" style={{ padding: "14px 16px", cursor: "pointer" }}>
          <span><span className="b">{stay.hotelName}</span><br /><span className="sm mu">Tap for details</span></span><span className="b">{usd(stay.quote.totalCents)}</span>
        </summary>
        <div className="col" style={{ padding: "0 16px 16px" }}><SummaryBody stay={stay} /></div>
      </details>
    </aside>
  );
}
