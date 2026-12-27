import { route } from "@/server/http";
import { parseSearch, search } from "@/server/services/search";

export const GET = route((req) => {
  const out = search(parseSearch(Object.fromEntries(req.nextUrl.searchParams)));
  return {
    city: out.city.name,
    hotels: out.results.map((h) => ({ slug: h.slug, name: h.name, area: h.area, stars: h.stars, score: h.score, fromCents: h.fromCents, totalCents: h.totalCents })),
  };
});
