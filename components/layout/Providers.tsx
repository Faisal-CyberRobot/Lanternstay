"use client";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Field";
import { api, ApiError, fieldErrors, focusFirstError } from "@/lib/client";
import { loginSchema, registerSchema } from "@/lib/schemas";

type Ctx = { openAuth: (reason?: string) => void; toast: (message: string) => void };
const AppContext = createContext<Ctx>({ openAuth: () => {}, toast: () => {} });
export const useApp = () => useContext(AppContext);

export function Providers({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<{ reason?: string } | null>(null);
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toast = useCallback((m: string) => {
    setMessage(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 4000);
  }, []);
  const openAuth = useCallback((reason?: string) => setAuth({ reason }), []);
  return (
    <AppContext.Provider value={{ openAuth, toast }}>
      {children}
      <div role="status" aria-live="polite">{message && <div className="note ok toast">{message}</div>}</div>
      <AuthDialog open={!!auth} reason={auth?.reason} onClose={() => setAuth(null)} />
    </AppContext.Provider>
  );
}

function AuthDialog({ open, reason, onClose }: { open: boolean; reason?: string; onClose: () => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const title = mode === "login" ? "Sign in" : "Create your account";
  return (
    <Dialog open={open} title={title} onClose={onClose}>
      {reason && <p className="mu">{reason}</p>}
      <AuthForm key={mode} mode={mode} onDone={onClose} />
      <p>
        {mode === "login" ? "New here? " : "Already have an account? "}
        <button type="button" className="btn t" onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Create an account" : "Sign in instead"}</button>
      </p>
    </Dialog>
  );
}

function AuthForm({ mode, onDone }: { mode: "login" | "register"; onDone: () => void }) {
  const router = useRouter();
  const { toast } = useApp();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const parsed = (mode === "login" ? loginSchema : registerSchema).safeParse(Object.fromEntries(new FormData(form)));
    setProblem("");
    if (!parsed.success) { setErrors(fieldErrors(parsed.error)); focusFirstError(form); return; }
    setErrors({}); setBusy(true);
    try {
      await api("POST", `/api/auth/${mode}`, parsed.data);
      toast(mode === "login" ? "Signed in" : "Account created");
      onDone();
      router.refresh();
    } catch (err) {
      const e2 = err as ApiError;
      setErrors(e2.fields); setProblem(Object.keys(e2.fields).length ? "" : e2.message); focusFirstError(form);
    } finally { setBusy(false); }
  }
  return (
    <form className="col" onSubmit={submit} onChange={(e) => { const n = (e.target as unknown as HTMLInputElement).name; setErrors((x) => ({ ...x, [n]: "" })); }} noValidate>
      {problem && <div className="note er" role="alert">{problem}</div>}
      {mode === "register" && (
        <div className="g2">
          <Input label="First name" name="firstName" autoComplete="given-name" error={errors.firstName} />
          <Input label="Last name" name="lastName" autoComplete="family-name" error={errors.lastName} />
        </div>
      )}
      <Input label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
      <Input label="Password" name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} error={errors.password} hint={mode === "register" ? "At least 10 characters" : undefined} />
      <button className="btn" disabled={busy}>{busy ? "Please wait" : mode === "login" ? "Sign in" : "Create account"}</button>
    </form>
  );
}

/** A button that opens the sign-in dialog; `auto` opens it once on arrival. */
export function SignInGate({ title, text }: { title: string; text: string }) {
  const { openAuth } = useApp();
  return (
    <div className="empty">
      <div><h2 className="h22">{title}</h2><p className="mu">{text}</p></div>
      <button type="button" className="btn" onClick={() => openAuth(text)}>Sign in to continue</button>
    </div>
  );
}
