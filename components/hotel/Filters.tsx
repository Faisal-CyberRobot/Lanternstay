"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useOptimistic, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Input, Select } from "@/components/ui/Field";

export type Facets = { stars: Record<string, number>; scores: Record<string, number>; facilities: Record<string, number>; freeCancel: number; deals: number };
const FILTER_KEYS = ["min", "max", "stars", "score", "facilities", "freeCancel", "deals"];

/** Filters and sorting live in the URL so they survive refresh and Back. */
function useQuery() {
  const router = useRouter(), path = usePathname(), actual = useSearchParams();
  const [pending, start] = useTransition();
  // Controls show the new choice at once, while the server is still filtering.
  const [shown, setShown] = useOptimistic(actual.toString());
  const params = new URLSearchParams(shown);
  const update = (change: (q: URLSearchParams) => void) => {
    const q = new URLSearchParams(shown);
    change(q);
    start(() => { setShown(q.toString()); router.replace(`${path}?${q}`, { scroll: false }); });
  };
  const set = (k: string, v: string) => update((q) => (v ? q.set(k, v) : q.delete(k)));
  const list = (k: string) => (params.get(k) ?? "").split(",").filter(Boolean);
  const toggle = (k: string, v: string) => set(k, list(k).includes(v) ? list(k).filter((x) => x !== v).join(",") : [...list(k), v].join(","));
  const clear = () => update((q) => FILTER_KEYS.forEach((k) => q.delete(k)));
  return { params, set, list, toggle, clear, update, pending };
}

function Check({ label, count, checked, onChange, radio }: { label: string; count: number; checked: boolean; onChange: () => void; radio?: string }) {
  return <label className="ck"><input type={radio ? "radio" : "checkbox"} name={radio} checked={checked} onChange={onChange} /><span>{label} <span className="mu">({count})</span></span></label>;
}
const Group = ({ title, children }: { title: string; children: ReactNode }) => <fieldset><legend><h3>{title}</h3></legend>{children}</fieldset>;

function Panel({ facets, total, idPrefix }: { facets: Facets; total: number; idPrefix: string }) {
  const { params, set, list, toggle, update } = useQuery();
  const [price, setPrice] = useState({ min: params.get("min") ?? "", max: params.get("max") ?? "" });
  const [error, setError] = useState("");
  const current = `${params.get("min") ?? ""}|${params.get("max") ?? ""}`;
  const [seen, setSeen] = useState(current);
  if (seen !== current) { const [min, max] = current.split("|"); setSeen(current); setPrice({ min, max }); setError(""); }
  function applyPrice(e: FormEvent) {
    e.preventDefault();
    const { min, max } = price;
    if ([min, max].some((v) => v && !/^\d+$/.test(v))) return setError("Use whole dollars, such as 150");
    if (min && max && Number(min) > Number(max)) return setError("The lowest price is above the highest");
    setError("");
    update((q) => { for (const [k, v] of Object.entries(price)) if (v) q.set(k, v); else q.delete(k); });
  }
  const score = params.get("score") ?? "";
  return (
    <div className="col t24">
      <form className="col t8" onSubmit={applyPrice} noValidate>
        <h3>Price a night (USD)</h3>
        <div className="g2">
          <Input label="From" inputMode="numeric" value={price.min} onChange={(e) => { setPrice({ ...price, min: e.target.value }); setError(""); }} aria-invalid={!!error || undefined} />
          <Input label="To" inputMode="numeric" value={price.max} onChange={(e) => { setPrice({ ...price, max: e.target.value }); setError(""); }} aria-invalid={!!error || undefined} />
        </div>
        {error && <span className="err" role="alert">{error}</span>}
        <button className="btn o">Apply price</button>
      </form>
      <Group title="Stars">{[5, 4, 3].map((n) => <Check key={n} label={`${n} stars`} count={facets.stars[n]} checked={list("stars").includes(String(n))} onChange={() => toggle("stars", String(n))} />)}</Group>
      <Group title="Guest score">
        {[["", "Any", total], ["9", "9 or higher", facets.scores["9"]], ["8.5", "8.5 or higher", facets.scores["8.5"]]].map(([v, label, n]) => (
          <Check key={label} radio={`${idPrefix}-score`} label={String(label)} count={Number(n)} checked={score === v} onChange={() => set("score", String(v))} />
        ))}
      </Group>
      <Group title="Facilities">
        {Object.entries(facets.facilities).map(([f, n]) => <Check key={f} label={f[0].toUpperCase() + f.slice(1)} count={n} checked={list("facilities").includes(f)} onChange={() => toggle("facilities", f)} />)}
      </Group>
      <Group title="Offers and policies">
        <Check label="Free cancellation" count={facets.freeCancel} checked={params.get("freeCancel") === "1"} onChange={() => set("freeCancel", params.get("freeCancel") ? "" : "1")} />
        <Check label="Deals only" count={facets.deals} checked={params.get("deals") === "1"} onChange={() => set("deals", params.get("deals") ? "" : "1")} />
      </Group>
    </div>
  );
}

export function SideFilters({ facets, total }: { facets: Facets; total: number }) {
  const { clear } = useQuery();
  return (
    <aside className="col wide-only" aria-label="Filters">
      <div className="row sp"><h2 className="h22">Filters</h2><button type="button" className="btn t" onClick={clear}>Clear</button></div>
      <Panel facets={facets} total={total} idPrefix="side" />
    </aside>
  );
}
export function MobileFilters({ facets, total, shown }: { facets: Facets; total: number; shown: number }) {
  const [open, setOpen] = useState(false);
  const { clear, params } = useQuery();
  const active = FILTER_KEYS.filter((k) => params.get(k)).length;
  return (
    <>
      <button type="button" className="btn o only-mobile" onClick={() => setOpen(true)}>Filters{active ? ` (${active})` : ""}</button>
      <Dialog open={open} title="Filters" onClose={() => setOpen(false)}>
        <Panel facets={facets} total={total} idPrefix="sheet" />
        <div className="row"><button type="button" className="btn o" onClick={clear}>Clear</button><button type="button" className="btn" style={{ flex: 1 }} onClick={() => setOpen(false)}>Show {shown} hotels</button></div>
      </Dialog>
    </>
  );
}
export function SortSelect({ options }: { options: Record<string, string> }) {
  const { params, set, pending } = useQuery();
  return (
    <div style={{ width: 220 }} aria-busy={pending}>
      <Select label="Sort by" value={params.get("sort") ?? "recommended"} onChange={(e) => set("sort", e.target.value)}>
        {Object.entries(options).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
      </Select>
    </div>
  );
}
export function ClearFilters() {
  const { clear } = useQuery();
  return <button type="button" className="btn" onClick={clear}>Clear all filters</button>;
}
