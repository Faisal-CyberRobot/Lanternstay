"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useApp } from "@/components/layout/Providers";
import { Input, Select } from "@/components/ui/Field";
import { api, ApiError, fieldErrors, focusFirstError } from "@/lib/client";
import { COUNTRIES, passwordSchema, profileSchema } from "@/lib/schemas";

type Profile = { firstName: string; lastName: string; email: string; phone: string; country: string };

export function DetailsForm({ initial }: { initial: Profile }) {
  const router = useRouter();
  const { toast } = useApp();
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);
  const bind = (k: keyof Profile) => ({ value: v[k], error: errors[k], onChange: (e: { target: { value: string } }) => { setV((s) => ({ ...s, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: "" })); } });
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const parsed = profileSchema.safeParse(v);
    setProblem("");
    if (!parsed.success) { setErrors(fieldErrors(parsed.error)); focusFirstError(form); return; }
    setErrors({}); setBusy(true);
    try {
      await api("PATCH", "/api/account", parsed.data);
      setV(parsed.data); setSaved(parsed.data); toast("Profile saved"); router.refresh();
    } catch (err) {
      const x = err as ApiError;
      setErrors(x.fields); setProblem(Object.keys(x.fields).length ? "" : x.message); focusFirstError(form);
    } finally { setBusy(false); }
  }
  return (
    <form className="col" onSubmit={submit} noValidate aria-label="Personal details">
      <div className="g2 stack">
        <Input label="First name" autoComplete="given-name" {...bind("firstName")} />
        <Input label="Last name" autoComplete="family-name" {...bind("lastName")} />
        <Input label="Email" type="email" autoComplete="email" {...bind("email")} />
        <Input label="Phone" type="tel" autoComplete="tel" {...bind("phone")} />
      </div>
      <Select label="Country" {...bind("country")}><option value="">Not set</option>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</Select>
      {problem && <div className="note er" role="alert">{problem}</div>}
      <div className="row wr"><button className="btn" disabled={busy}>{busy ? "Saving" : "Save details"}</button>{dirty && <span className="pill wa">Unsaved changes</span>}</div>
    </form>
  );
}

export function PasswordForm() {
  const { toast } = useApp();
  const empty = { current: "", next: "", repeat: "" };
  const [v, setV] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const bind = (k: keyof typeof empty) => ({ type: "password", value: v[k], error: errors[k], onChange: (e: { target: { value: string } }) => { setV((s) => ({ ...s, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: "" })); } });
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const parsed = passwordSchema.safeParse(v);
    const found = parsed.success ? {} as Record<string, string> : fieldErrors(parsed.error);
    if (v.next !== v.repeat) found.repeat = "The two passwords don't match";
    setErrors(found); setProblem("");
    if (!parsed.success || Object.keys(found).length) return focusFirstError(form);
    setBusy(true);
    try { await api("POST", "/api/account/password", parsed.data); setV(empty); toast("Password changed"); }
    catch (err) {
      const x = err as ApiError;
      setErrors(x.fields); setProblem(Object.keys(x.fields).length ? "" : x.message); focusFirstError(form);
    } finally { setBusy(false); }
  }
  return (
    <form className="col" onSubmit={submit} noValidate aria-label="Change password">
      <Input label="Current password" autoComplete="current-password" {...bind("current")} />
      <div className="g2 stack">
        <Input label="New password" autoComplete="new-password" hint="At least 10 characters" {...bind("next")} />
        <Input label="Repeat new password" autoComplete="new-password" {...bind("repeat")} />
      </div>
      {problem && <div className="note er" role="alert">{problem}</div>}
      <div><button className="btn o" disabled={busy}>{busy ? "Changing" : "Change password"}</button></div>
    </form>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const { toast } = useApp();
  return <button type="button" className="btn t" onClick={async () => {
    try { await api("POST", "/api/auth/logout"); toast("Signed out"); router.push("/"); router.refresh(); }
    catch (e) { toast((e as ApiError).message); }
  }}>Sign out</button>;
}
