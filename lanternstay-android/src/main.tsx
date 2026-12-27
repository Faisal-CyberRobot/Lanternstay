import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/instrument-sans";
import "@web/app/globals.css";
import "./app.css";
import "./api";
import { App as Native } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Providers } from "@/components/layout/Providers";
import { currentUser } from "@/server/session";
import { seed } from "@/server/db/seed";
import NotFound from "@web/app/not-found";
import ErrorState from "@web/app/error";
import Home from "@web/app/page";
import Search from "@web/app/search/page";
import Hotel from "@web/app/hotels/[slug]/page";
import Rooms from "@web/app/hotels/[slug]/rooms/page";
import Guest from "@web/app/booking/guest/page";
import Review from "@web/app/booking/review/page";
import Payment from "@web/app/booking/payment/page";
import Confirmation from "@web/app/booking/confirmation/[reference]/page";
import Bookings from "@web/app/bookings/page";
import Account from "@web/app/account/page";
import { openDb, saveDb } from "./shims/db";
import { NotFoundSignal, Redirect, router, useVersion } from "./shims/navigation";

type Page = (props: { params: Promise<never>; searchParams: Promise<never> }) => Promise<ReactNode>;
// The same 10 pages as the website.
const pages: [RegExp, string[], unknown][] = [
  [/^\/$/, [], Home], [/^\/search$/, [], Search], [/^\/hotels\/([^/]+)$/, ["slug"], Hotel], [/^\/hotels\/([^/]+)\/rooms$/, ["slug"], Rooms],
  [/^\/booking\/guest$/, [], Guest], [/^\/booking\/review$/, [], Review], [/^\/booking\/payment$/, [], Payment],
  [/^\/booking\/confirmation\/([^/]+)$/, ["reference"], Confirmation], [/^\/bookings$/, [], Bookings], [/^\/account$/, [], Account],
];

async function render(): Promise<ReactNode> {
  for (const [regex, names, page] of pages) {
    const match = location.pathname.match(regex);
    if (!match) continue;
    const params = Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(match[i + 1])]));
    return (page as Page)({ params: Promise.resolve(params) as Promise<never>, searchParams: Promise.resolve(Object.fromEntries(new URLSearchParams(location.search))) as Promise<never> });
  }
  return <NotFound />;
}

function App() {
  const version = useVersion();
  const [view, setView] = useState<{ body: ReactNode; path: string; firstName: string | null } | null>(null);
  useEffect(() => {
    let stale = false;
    (async () => {
      let body: ReactNode;
      try { body = await render(); }
      catch (e) {
        if (e instanceof Redirect) return router.replace(e.href);
        if (e instanceof NotFoundSignal) body = <NotFound />;
        else { console.error(e); body = <ErrorState error={e as Error} reset={router.refresh} />; }
      }
      const user = await currentUser();
      if (!stale) setView({ body, path: location.pathname, firstName: user?.firstName ?? null });
    })();
    return () => { stale = true; };
  }, [version]);
  if (!view) return null;
  return (
    <Providers>
      <Header firstName={view.firstName} />
      <main id="main" tabIndex={-1}><div key={view.path}>{view.body}</div></main>
      <Footer />
    </Providers>
  );
}

async function start() {
  await openDb();
  if (seed()) await saveDb();
  // Android's back button goes to the previous screen, and leaves the app from the first one.
  if (Capacitor.isNativePlatform()) Native.addListener("backButton", ({ canGoBack }) => (canGoBack ? history.back() : Native.exitApp()));
  createRoot(document.getElementById("root")!).render(<App />);
}
start().catch((e) => { console.error(e); document.getElementById("root")!.textContent = "Lanternstay couldn't start. Please reopen the app."; });
