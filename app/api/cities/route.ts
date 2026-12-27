import { route } from "@/server/http";
import { listCities } from "@/server/services/catalog";

export const GET = route((req) => {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase();
  return { cities: listCities().filter((c) => `${c.name}, ${c.country}`.toLowerCase().includes(q)).map(({ slug, name, country }) => ({ slug, name, country })) };
});
