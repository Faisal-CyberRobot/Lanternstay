"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Input, Select } from "@/components/ui/Field";
import { addDays, isYmd, todayIn } from "@/lib/dates";
import { focusFirstError } from "@/lib/client";
import { stayProblems } from "@/lib/schemas";

export type CityOption = { name: string; country: string; timezone: string };
export type Stay = { destination: string; checkIn: string; checkOut: string; guests: number };

export function SearchForm({ cities, initial, label = "Search" }: { cities: CityOption[]; initial: Stay; label?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [stay, setStay] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const key = JSON.stringify(initial);
  const [seen, setSeen] = useState(key);
  if (seen !== key) { setSeen(key); setStay(initial); setErrors({}); }
  const set = (patch: Partial<Stay>) => {
    setStay((s) => ({ ...s, ...patch }));
    setErrors((x) => Object.fromEntries(Object.entries(x).filter(([k]) => !(k in patch))));
  };
  const find = (text: string) => cities.find((c) => [c.name, `${c.name}, ${c.country}`].some((n) => n.toLowerCase() === text.trim().toLowerCase()));
  const today = todayIn(find(stay.destination)?.timezone ?? "UTC");

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const city = find(stay.destination);
    const problems = stayProblems(stay.checkIn, stay.checkOut, city?.timezone ?? "UTC");
    if (!city) problems.destination = stay.destination.trim() ? "Choose a city from the list" : "Choose a destination";
    setErrors(problems);
    if (Object.keys(problems).length) return focusFirstError(e.currentTarget);
    const q = new URLSearchParams(params.toString()); // keeps filters and sorting
    q.delete("notice");
    for (const [k, v] of Object.entries({ ...stay, destination: city!.name })) q.set(k, String(v));
    start(() => router.push(`/search?${q}`));
  }

  return (
    <form className="search" onSubmit={submit} noValidate role="search" aria-label="Find hotels">
      <Input className="wide" label="Destination" list="city-list" placeholder="Where to?" autoComplete="off" value={stay.destination} onChange={(e) => set({ destination: e.target.value })} error={errors.destination} />
      <datalist id="city-list">{cities.map((c) => <option key={c.name} value={c.name}>{c.country}</option>)}</datalist>
      <Input label="Check-in" type="date" min={today} value={stay.checkIn} error={errors.checkIn}
        onChange={(e) => { const v = e.target.value; set({ checkIn: v, ...(isYmd(v) && stay.checkOut <= v ? { checkOut: addDays(v, 1) } : {}) }); }} />
      <Input label="Check-out" type="date" min={isYmd(stay.checkIn) ? addDays(stay.checkIn, 1) : today} value={stay.checkOut} error={errors.checkOut} onChange={(e) => set({ checkOut: e.target.value })} />
      <Select className="wide" label="Guests" value={stay.guests} onChange={(e) => set({ guests: Number(e.target.value) })} error={errors.guests}>
        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n} {n === 1 ? "guest" : "guests"}</option>)}
      </Select>
      <button className="btn" disabled={pending}>{pending ? "Searching" : label}</button>
    </form>
  );
}
