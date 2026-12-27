"use client";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Input, Select } from "@/components/ui/Field";
import { focusFirstError } from "@/lib/client";
import { addDays, todayIn } from "@/lib/dates";
import { stayProblems } from "@/lib/schemas";

export function DatesForm({ initial, timeZone }: { initial: { checkIn: string; checkOut: string; guests: number }; timeZone: string }) {
  const router = useRouter(), path = usePathname();
  const [stay, setStay] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>(() => stayProblems(initial.checkIn, initial.checkOut, timeZone));
  const [pending, start] = useTransition();
  const key = JSON.stringify(initial);
  const [seen, setSeen] = useState(key);
  if (seen !== key) { setSeen(key); setStay(initial); setErrors(stayProblems(initial.checkIn, initial.checkOut, timeZone)); }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const problems = stayProblems(stay.checkIn, stay.checkOut, timeZone);
    setErrors(problems);
    if (Object.keys(problems).length) return focusFirstError(e.currentTarget);
    start(() => router.replace(`${path}?${new URLSearchParams({ ...stay, guests: String(stay.guests) })}`, { scroll: false }));
  }
  return (
    <form className="col" onSubmit={submit} noValidate>
      <div className="g2">
        <Input label="Check-in" type="date" min={todayIn(timeZone)} value={stay.checkIn} error={errors.checkIn} onChange={(e) => { setStay({ ...stay, checkIn: e.target.value }); setErrors((x) => ({ ...x, checkIn: "" })); }} />
        <Input label="Check-out" type="date" min={addDays(todayIn(timeZone), 1)} value={stay.checkOut} error={errors.checkOut} onChange={(e) => { setStay({ ...stay, checkOut: e.target.value }); setErrors((x) => ({ ...x, checkOut: "" })); }} />
      </div>
      <Select label="Guests" value={stay.guests} onChange={(e) => setStay({ ...stay, guests: Number(e.target.value) })}>
        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n} {n === 1 ? "guest" : "guests"}</option>)}
      </Select>
      <button className="btn o" disabled={pending}>{pending ? "Checking" : "Update dates"}</button>
    </form>
  );
}
