type Saved = { value: string; expires: number };
export function readCookie(name: string): { value: string } | undefined {
  const raw = localStorage.getItem(`cookie:${name}`);
  if (!raw) return undefined;
  const c = JSON.parse(raw) as Saved;
  return c.expires > Date.now() ? { value: c.value } : undefined;
}
export const writeCookie = (name: string, value: string, maxAge: number) => localStorage.setItem(`cookie:${name}`, JSON.stringify({ value, expires: Date.now() + maxAge * 1000 }));
export const removeCookie = (name: string) => localStorage.removeItem(`cookie:${name}`);
