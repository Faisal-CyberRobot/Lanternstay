import Link from "next/link";
import { Suspense } from "react";
import { SearchForm } from "@/components/hotel/SearchForm";
import { Notice } from "@/components/ui/Notice";
import { usd } from "@/lib/money";
import { fromPrice, listCities, loadHotels } from "@/server/services/catalog";
import { one, type Query } from "@/server/stay";

export default async function Home({ searchParams }: { searchParams: Promise<Query> }) {
  const notice = one((await searchParams).notice);
  const cities = listCities();
  const hotels = loadHotels();
  // The best-rated hotel in each of four cities.
  const featured = cities.slice(0, 4).map((c) => hotels.filter((h) => h.cityId === c.id).sort((a, b) => b.score - a.score)[0]);
  const deals = [
    { slug: "lisbon", title: "Spring in Lisbon", text: "Hillside hotels with terraces over the river.", image: "/images/terraces/lisbon.svg" },
    { slug: "istanbul", title: "Istanbul by the water", text: "Rooms a short walk from the Bosphorus.", image: "/images/rooms/bosphorus-lantern-3.svg" },
    { slug: "kyoto", title: "Slow mornings in Kyoto", text: "Traditional houses near the temples.", image: "/images/breakfast.svg" },
  ].map((d) => {
    const city = cities.find((c) => c.slug === d.slug)!;
    return { ...d, city, pct: Math.max(...hotels.filter((h) => h.cityId === city.id).map((h) => h.discountPct)) };
  });

  return (
    <>
      <section className="hero">
        <div className="pic"><img className="cover" src="/images/hero.svg" alt="" /></div>
        <div className="wrap in">
          <h1>City hotels worth the walk back to</h1>
          <div className="col">
            <Notice code={notice} />
            <Suspense><SearchForm cities={cities} initial={{ destination: "", checkIn: "", checkOut: "", guests: 2 }} /></Suspense>
          </div>
        </div>
      </section>

      <section className="wrap sec col t24">
        <h2>Where to?</h2>
        <div className="g6">
          {cities.map((c) => (
            <Link key={c.slug} href={`/search?destination=${encodeURIComponent(c.name)}`} className="col t8 plain-link">
              <span style={{ display: "block", height: 170, borderRadius: 14, overflow: "hidden" }}><img className="cover" src={`/images/cities/${c.slug}.svg`} alt="" /></span>
              <span><span className="b" style={{ display: "block" }}>{c.name}</span><span className="mu sm">{hotels.filter((h) => h.cityId === c.id).length} hotels</span></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mist">
        <div className="wrap sec col t24">
          <h2>Highly rated stays</h2>
          <div className="g4">
            {featured.map((h) => (
              <Link key={h.slug} href={`/hotels/${h.slug}`} className="card col plain-link" style={{ gap: 0 }}>
                <div style={{ height: 200, position: "relative" }}>
                  <img className="cover" src={h.image} alt="" />
                  <span style={{ position: "absolute", left: 12, bottom: 12 }} className="tag"><span style={{ fontSize: 20 }}>{usd(fromPrice(h))}</span><span className="sm">a night</span></span>
                </div>
                <div className="row sp" style={{ padding: 16 }}>
                  <div><h3>{h.name}</h3><p className="mu sm">{h.area}, {h.city.name}</p></div>
                  <span className="pill score" aria-label={`Guest score ${h.score}`}>{h.score.toFixed(1)}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap sec col t24">
        <h2>Current deals</h2>
        <div className="g3">
          {deals.map((d) => (
            <div key={d.slug} className="card col" style={{ gap: 0 }}>
              <div style={{ height: 190 }}><img className="cover" src={d.image} alt="" /></div>
              <div className="pad col t8" style={{ flex: 1 }}>
                <span className="pill deal">Up to {d.pct}% off</span>
                <h3>{d.title}</h3>
                <p className="mu">{d.text}</p>
                <div style={{ marginTop: "auto", paddingTop: 8 }}><Link className="btn o" href={`/search?destination=${d.city.name}&deals=1`}>See {d.city.name} deals</Link></div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
