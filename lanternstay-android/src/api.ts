/** Sends the app's own /api calls to the same route handlers the web version runs on its server. */
import { saveDb } from "./shims/db";
import { NextRequest } from "./shims/server";

type Handler = (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;
const modules = import.meta.glob("@web/app/api/**/route.ts", { eager: true }) as Record<string, Record<string, Handler>>;
const routes = Object.entries(modules).map(([file, handlers]) => {
  const names: string[] = [];
  const pattern = file.replace(/^.*\/app/, "").replace(/\/route\.ts$/, "").replace(/\[(\w+)\]/g, (_, n) => { names.push(n); return "([^/]+)"; });
  return { regex: new RegExp(`^${pattern}$`), names, handlers };
});

const realFetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input), location.origin);
  if (url.origin !== location.origin || !url.pathname.startsWith("/api/")) return realFetch(input, init);
  for (const r of routes) {
    const match = url.pathname.match(r.regex);
    const handler = match && r.handlers[init?.method ?? "GET"];
    if (!handler) continue;
    const params = Object.fromEntries(r.names.map((n, i) => [n, decodeURIComponent(match![i + 1])]));
    const response = await handler(new NextRequest(url, init), { params: Promise.resolve(params) });
    if ((init?.method ?? "GET") !== "GET") await saveDb();
    return response;
  }
  return new Response("Not found", { status: 404 });
};
