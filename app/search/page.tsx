import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ClearFilters, MobileFilters, SideFilters, SortSelect } from "@/components/hotel/Filters";
import { SearchForm } from "@/components/hotel/SearchForm";
import { Icon, Stars } from "@/components/ui/Icon";
import { formatDate } from "@/lib/dates";
import { usd } from "@/lib/money";
import { findCity, listCities } from "@/server/services/catalog";
import { SORTS, parseSearch, search, searchProblems } from "@/server/services/search";
import { one, stayFrom, type Query } from "@/server/stay";

export const metadata: Metadata = { title: "Hotels" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const cities = listCities();
  const destination = one(query.destination);
  const stay = stayFrom(query, findCity(destination)?.timezone);
  const params = { ...parseSearch(query), destination, ...stay };
  const problems = destination ? searchProblems(params) : null;
  const data = problems && !Object.keys(problems).length ? search(params) : null;
  // Only valid dates can be formatted, and `data` exists only when the dates are valid.
  const nights = data ? `${formatDate(stay.checkIn, "short")} to ${formatDate(stay.checkOut, "short")}` : "";
  const link = (slug: string) => `/hotels/${slug}?${new URLSearchParams({ checkIn: stay.checkIn, checkOut: stay.checkOut, guests: String(stay.guests) })}`;

  return (
    <>
      <div className="mist">
        <div className="wrap" style={{ paddingBlock: 20 }}>
          <Suspense><SearchForm cities={cities} initial={{ destination, ...stay }} label={destination ? "Update search" : "Search"} /></Suspense>
        </div>
      </div>

      {!destination ? (
        <div className="wrap sec col t24">
          <div><h1>Where would you like to stay?</h1><p className="mu">Choose a city, or enter your dates above.</p></div>
          <div className="g6">
            {cities.map((c) => (
              <Link key={c.slug} href={`/search?destination=${encodeURIComponent(c.name)}`} className="col t8 plain-link">
                <span style={{ display: "block", height: 150, borderRadius: 14, overflow: "hidden" }}><img className="cover" src={`/images/cities/${c.slug}.svg`} alt="" /></span>
                <span className="b">{c.name}</span>
              </Link>
            ))}
          </div>
        </div>
      ) : !data ? (
        <div className="wrap sec">
          <div className="empty" role="alert">
            <div><h1>Check your search</h1><ul className="mu">{Object.values(problems!).map((p) => <li key={p}>{p}</li>)}</ul></div>
            <Link className="btn" href={findCity(destination) ? `/search?destination=${encodeURIComponent(findCity(destination)!.name)}` : "/search"}>{findCity(destination) ? "Use suggested dates" : "See all cities"}</Link>
          </div>
        </div>
      ) : (
        <div className="wrap split rail" style={{ paddingBlock: "32px 56px" }}>
          <Suspense><SideFilters facets={data.facets} total={data.availableCount} /></Suspense>
          <div className="col">
            <div className="row sp wr">
              <div aria-live="polite">
                <h1>{data.results.length} {data.results.length === 1 ? "hotel" : "hotels"} in {data.city.name}</h1>
                <p className="mu">{nights}, {stay.guests} {stay.guests === 1 ? "guest" : "guests"}</p>
              </div>
              <div className="row wr" style={{ alignItems: "flex-end" }}>
                <Suspense><MobileFilters facets={data.facets} total={data.availableCount} shown={data.results.length} /><SortSelect options={SORTS} /></Suspense>
              </div>
            </div>

            {!data.results.length && (
              <div className="empty">
                <div><h2 className="h22">No hotels match</h2><p className="mu">{data.availableCount ? `${data.availableCount} hotels are free for your dates, but none match these filters.` : "Every hotel here is full for these dates or too small for your party. Try other dates or fewer guests."}</p></div>
                {data.availableCount > 0 && <Suspense><ClearFilters /></Suspense>}
              </div>
            )}

            {data.results.map((h) => (
              <article key={h.slug} className="card hcard">
                <div className="ph" style={{ minHeight: 190 }}><img className="cover" src={h.image} alt={`${h.name} seen from the street`} /></div>
                <div className="pad col t8">
                  <div className="row t8 wr"><Stars n={h.stars} />{h.discountPct > 0 && <span className="pill deal">{h.discountPct}% off</span>}</div>
                  <h2 className="h22"><Link href={link(h.slug)} className="plain-link">{h.name}</Link></h2>
                  <p className="mu sm">{h.area}, {data.city.name}</p>
                  <div className="row t8"><span className="pill score">{h.score.toFixed(1)}</span><span className="sm mu">{h.reviews.length} reviews</span></div>
                  <ul className="row wr" style={{ gap: "4px 14px" }}>{h.amenities.filter((a) => !["aircon", "reception"].includes(a.id)).map((a) => <li key={a.id} className="row t4 sm"><Icon name="check" size={16} />{a.label}</li>)}</ul>
                  {h.freeCancellation && <span className="pill ok">Free cancellation available</span>}
                </div>
                <div className="side">
                  {h.discountPct > 0 && <span className="mu sm"><s>{usd(h.wasCents)}</s> before discount</span>}
                  <span className="tag"><span style={{ fontSize: 20 }}>{usd(h.fromCents)}</span><span className="sm">{h.roomsNeeded > 1 ? "a room a night" : "a night"}</span></span>
                  <span className="sm mu">{usd(h.totalCents)} total with tax{h.roomsNeeded > 1 ? ` for ${h.roomsNeeded} rooms` : ""}</span>
                  <Link className="btn full" href={link(h.slug)} aria-label={`View ${h.name}`}>View hotel</Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
