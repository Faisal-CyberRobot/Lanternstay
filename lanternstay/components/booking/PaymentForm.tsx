"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Input } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { TEST_CARDS, findTestCard } from "@/lib/cards";
import { api, ApiError, focusFirstError } from "@/lib/client";
import { usd } from "@/lib/money";

/** randomUUID needs https or localhost, so fall back for other addresses on a local network. */
const newKey = () => crypto.randomUUID?.() ?? "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16));

export function PaymentForm({ reference, totalCents, msLeft, payer }: { reference: string; totalCents: number; msLeft: number; payer: string }) {
  const [card, setCard] = useState({ name: payer, number: "", expiry: "", cvc: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [declined, setDeclined] = useState(false);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(Math.round(msLeft / 1000));
  const key = useRef("");
  const edit = (k: keyof typeof card, value: string) => {
    if (k === "number") key.current = ""; // a different card is a new attempt
    setCard((s) => ({ ...s, [k]: value }));
    setErrors((x) => ({ ...x, [k]: "" }));
  };

  useEffect(() => {
    const end = Date.now() + msLeft;
    const timer = setInterval(() => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000))), 1000);
    return () => clearInterval(timer);
  }, [msLeft]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const found = findTestCard(card.number);
    const month = card.expiry.match(/^(0[1-9]|1[0-2])\s*\/\s*(\d{2})$/);
    const now = new Date();
    const problems: Record<string, string> = {};
    if (!card.name.trim()) problems.name = "Enter the name on the card";
    if (!found) problems.number = "Only the two test cards are accepted. Never enter a real card.";
    if (!month) problems.expiry = "Use MM / YY";
    else if (new Date(2000 + Number(month[2]), Number(month[1]), 1) <= now) problems.expiry = "This date has passed";
    if (!/^\d{3}$/.test(card.cvc)) problems.cvc = "Enter 3 digits";
    setErrors(problems); setProblem(""); setDeclined(false);
    if (!found || Object.keys(problems).length) return focusFirstError(form);

    setBusy(true);
    key.current ||= newKey(); // reused if the connection drops, so a retry can't charge twice
    try {
      // Only the simulated outcome and last four digits leave the browser.
      const out = await api<{ status: string; reference: string }>("POST", `/api/bookings/${reference}/pay`, {
        token: found.token, brand: "Visa", last4: found.number.slice(-4), idempotencyKey: key.current,
      });
      key.current = "";
      // A full load drops every cached booking step, so Back can't show the payment form again.
      if (out.status === "succeeded") return window.location.replace(`/booking/confirmation/${out.reference}`);
      setDeclined(true); setBusy(false);
    } catch (err) {
      const x = err as ApiError;
      if (x.code === "HOLD_EXPIRED") setLeft(0);
      setProblem(x.message); setBusy(false);
    }
  }
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

  if (left === 0)
    return (
      <div className="col t8">
        <div className="note wa" role="alert"><Icon name="clock" /><span><b>Your 15-minute hold ended.</b> Nothing was charged. Go back to the review and we will check the room again.</span></div>
        <div><Link className="btn" href="/booking/review">Back to review</Link></div>
      </div>
    );
  return (
    <form className="col t24" onSubmit={submit} noValidate>
      <div className="row t8 b"><Icon name="clock" /><span role="timer">Room held for {clock}</span></div>
      <section className="col">
        <h2>Pick a test card</h2>
        <div className="g2 stack">
          {TEST_CARDS.map((c) => {
            const on = findTestCard(card.number)?.token === c.token;
            return (
              <div key={c.token} className={`rate ${on ? "sel" : ""}`}>
                <span className="b">{c.label}</span><span className="sm mu">{c.number}</span>
                <button type="button" className="btn o" aria-pressed={on} onClick={() => { key.current = ""; setCard((s) => ({ ...s, number: c.number, expiry: s.expiry || "12 / 30", cvc: s.cvc || "123" })); setErrors({}); setDeclined(false); }}>{on ? "In use" : `Use this card`}</button>
              </div>
            );
          })}
        </div>
      </section>
      <section className="col">
        <h2>Card details</h2>
        <Input label="Name on card" autoComplete="off" value={card.name} error={errors.name} onChange={(e) => edit("name", e.target.value)} />
        <Input label="Card number" inputMode="numeric" autoComplete="off" value={card.number} error={errors.number} onChange={(e) => edit("number", e.target.value)} />
        <div className="g2">
          <Input label="Expiry" placeholder="MM / YY" autoComplete="off" value={card.expiry} error={errors.expiry} onChange={(e) => edit("expiry", e.target.value)} />
          <Input label="Security code" inputMode="numeric" autoComplete="off" maxLength={3} value={card.cvc} error={errors.cvc} onChange={(e) => edit("cvc", e.target.value)} />
        </div>
      </section>
      {declined && <div className="note er" role="alert"><span><b>The card was declined.</b> Nothing was charged. Your room is still held for {clock}, so you can try another card.</span></div>}
      {problem && <div className="note er" role="alert">{problem}</div>}
      <button className="btn full" disabled={busy}>{busy ? "Processing payment" : `Pay ${usd(totalCents)}`}</button>
    </form>
  );
}
