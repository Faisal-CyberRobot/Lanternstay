import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
let version = 0;
export function subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; }
function changed() { version++; listeners.forEach((f) => f()); }
window.addEventListener("popstate", changed);
export const useVersion = () => useSyncExternalStore(subscribe, () => version);

type Options = { scroll?: boolean };
export const router = {
  push(href: string, o: Options = {}) { history.pushState(null, "", href); changed(); if (o.scroll !== false) scrollTo(0, 0); },
  replace(href: string, o: Options = {}) { history.replaceState(null, "", href); changed(); if (o.scroll !== false) scrollTo(0, 0); },
  refresh: changed,
};
export const useRouter = () => router;
export function usePathname() { useVersion(); return location.pathname; }
export function useSearchParams() { useVersion(); return new URLSearchParams(location.search); }

export class Redirect { constructor(public href: string) {} }
export class NotFoundSignal {}
export function redirect(href: string): never { throw new Redirect(href); }
export function notFound(): never { throw new NotFoundSignal(); }
