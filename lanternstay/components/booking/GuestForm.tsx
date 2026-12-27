"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { api, ApiError, fieldErrors, focusFirstError } from "@/lib/client";
import { ARRIVALS, COUNTRIES, LIMITS, guestSchema } from "@/lib/schemas";

export type GuestValues = { firstName: string; lastName: string; email: string; phone: string; country: string; arrival: string; requests: string };

export function GuestForm({ initial, backHref }: { initial: GuestValues; backHref: string }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const bind = (k: keyof GuestValues) => ({ name: k, value: v[k], error: errors[k], onChange: (e: { target: { value: string } }) => { setV((s) => ({ ...s, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: "" })); } });

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const parsed = guestSchema.safeParse(v);
    setProblem("");
    if (!parsed.success) { setErrors(fieldErrors(parsed.error)); focusFirstError(form); return; }
    setErrors({}); setBusy(true);
    try {
      await api("PUT", "/api/draft/guest", parsed.data);
      router.push("/booking/review");
    } catch (err) {
      const x = err as ApiError;
      setErrors(x.fields); setProblem(x.message); setBusy(false); focusFirstError(form);
    }
  }
  return (
    <form className="col t24" onSubmit={submit} noValidate>
      {problem && <div className="note er" role="alert">{problem}</div>}
      <section className="col">
        <h2>Main guest</h2>
        <div className="g2 stack">
          <Input label="First name" autoComplete="given-name" {...bind("firstName")} />
          <Input label="Last name" autoComplete="family-name" {...bind("lastName")} />
          <Input label="Email" type="email" autoComplete="email" hint="Shown on your confirmation" {...bind("email")} />
          <Input label="Phone" type="tel" autoComplete="tel" {...bind("phone")} />
        </div>
        <Select label="Country" autoComplete="country-name" {...bind("country")}>
          <option value="">Choose a country</option>
          {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
        </Select>
      </section>
      <section className="col">
        <h2>Anything else?</h2>
        <Select label="Arrival time" {...bind("arrival")}>{ARRIVALS.map((a) => <option key={a}>{a}</option>)}</Select>
        <Textarea label="Special requests (optional)" maxLength={LIMITS.requests} hint={`${v.requests.length} of ${LIMITS.requests} characters. Requests are not guaranteed.`} {...bind("requests")} />
      </section>
      <div className="row sp wr">
        <Link className="btn t" href={backHref}>Back to rooms</Link>
        <button className="btn" disabled={busy}>{busy ? "Saving" : "Review booking"}</button>
      </div>
    </form>
  );
}
