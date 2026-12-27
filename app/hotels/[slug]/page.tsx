import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DatesForm } from "@/components/hotel/DatesForm";
import { Gallery } from "@/components/hotel/Gallery";
import { Icon, Stars } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { formatDate } from "@/lib/dates";
import { usd } from "@/lib/money";
import { stayProblems } from "@/lib/schemas";
import { fromPrice, hotelBySlug, hotelImages, roomOffers, roomsNeeded } from "@/server/services/catalog";
import { getDraft } from "@/server/services/drafts";
import { draftToken } from "@/server/session";
import { one, stayFrom, type Query } from "@/server/stay";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Query> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: hotelBySlug((await params).slug)?.name ?? "Hotel not found" };
}

export default async function HotelPage({ params, searchParams }: Props) {
  const hotel = hotelBySlug((await params).slug);
  if (!hotel) notFound();
  const query = await searchParams;
  const stay = stayFrom(query, hotel.city.timezone);
  const invalid = Object.keys(stayProblems(stay.checkIn, stay.checkOut, hotel.city.timezone)).length > 0;
  // Rooms the visitor is holding but hasn't paid for still count as free to them.
  const own = getDraft(await draftToken())?.bookingId;
  const rooms = invalid ? [] : roomOffers(hotel, stay.checkIn, stay.checkOut, 1, own);
  const bookable = rooms.flatMap((t) => { const n = roomsNeeded(t, stay.guests); return n ? t.offers.map((o) => ({ ...o, n })) : []; });
  const cheapest = bookable.sort((a, b) => a.quote.nightlyAfterDiscountCents * a.n - b.quote.nightlyAfterDiscountCents * b.n)[0];
  const q = new URLSearchParams({ checkIn: stay.checkIn, checkOut: stay.checkOut, guests: String(stay.guests) });
  const roomsHref = `/hotels/${hotel.slug}/rooms?${q}`;
  const price = cheapest?.quote.nightlyAfterDiscountCents ?? fromPrice(hotel);
  const rooms2 = cheapest && cheapest.n > 1 ? cheapest.n : 0;
  const total = cheapest ? roomOffers(hotel, stay.checkIn, stay.checkOut, cheapest.n, own).flatMap((t) => t.offers).find((o) => o.rate.id === cheapest.rate.id)!.quote.totalCents : 0;

  return (
    <>
      <div className="wrap col t24" style={{ paddingBlock: "24px 56px" }}>
        <Notice code={one(query.notice)} />
        <p className="sm"><Link href={`/search?destination=${encodeURIComponent(hotel.city.name)}&${q}`} style={{ display: "inline-flex", alignItems: "center", minHeight: 44 }}>Back to hotels in {hotel.city.name}</Link></p>
        <div className="row sp wr">
          <div className="col t8"><Stars n={hotel.stars} /><h1>{hotel.name}</h1><p className="row t4 mu"><Icon name="pin" size={18} />{hotel.address}</p></div>
          <div className="row t8"><span className="pill score" style={{ fontSize: 18 }}>{hotel.score.toFixed(1)}</span><span>{hotel.score >= 9 ? "Excellent" : hotel.score >= 8 ? "Very good" : "Good"}<br /><span className="mu sm">{hotel.reviews.length} reviews</span></span></div>
        </div>
        <Gallery images={hotelImages(hotel.id).map(({ path, alt }) => ({ path, alt }))} />
        <div className="split">
          <div className="col t40">
            <section className="col t8"><h2>{hotel.tagline}</h2><p style={{ maxWidth: "66ch" }}>{hotel.description}</p></section>
            <section className="col"><h2>Facilities</h2><ul className="g2">{hotel.amenities.map((a) => <li key={a.id} className="row t8"><Icon name="check" />{a.label}</li>)}</ul></section>
            <section className="col">
              <h2>Rooms for your dates</h2>
              <div className="g3" style={{ gap: 16 }} tabIndex={0} role="group" aria-label="Room types">
                {hotel.roomTypes.map((t) => {
                  const offer = rooms.find((r) => r.id === t.id);
                  return (
                    <div key={t.id} className="card">
                      <div style={{ height: 150 }}><img className="cover" src={t.image} alt={`${t.name} room`} /></div>
                      <div className="col t8" style={{ padding: 16 }}>
                        <h3>{t.name}</h3>
                        <p className="mu sm">{t.beds}, {t.sizeM2} m², sleeps {t.capacity}</p>
                        {!offer ? <p className="mu sm">Choose dates to see the price</p> : offer.free === 0 ? <span className="pill er">Sold out</span> : (
                          <p><span className="b">{usd(Math.min(...offer.offers.map((o) => o.quote.nightlyAfterDiscountCents)))}</span> <span className="mu sm">a night</span></p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
            <section className="col">
              <h2>Guest reviews</h2>
              <div className="g2 stack" style={{ gap: 24 }}>
                {hotel.reviews.map((r) => (
                  <div key={r.id} className="col t8">
                    <div className="row t8"><span className="pill score">{(r.score / 10).toFixed(1)}</span><span className="b">{r.author}</span></div>
                    <p>{r.body}</p>
                    <p className="mu sm">Stayed {new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${r.stayedOn}-01T00:00:00Z`))}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
          <aside className="card pad col below" aria-label="Your dates" id="dates">
            <h3>Your dates</h3>
            <DatesForm initial={stay} timeZone={hotel.city.timezone} />
            {invalid ? <span className="pill wa">Choose valid dates</span> : cheapest ? <span className="pill ok"><Icon name="check" size={16} />Rooms available</span> : <span className="pill er">No rooms for {stay.guests} guests on these dates</span>}
            {cheapest && (
              <>
                <div className="hr" />
                <div className="col t4">
                  <span className="mu sm">{formatDate(stay.checkIn, "short")} to {formatDate(stay.checkOut, "short")}</span>
                  <div><span className="tag"><span style={{ fontSize: 20 }}>{usd(price)}</span><span className="sm">{rooms2 ? "a room a night" : "a night"}</span></span></div>
                  <span className="mu sm">From {usd(total)} total{rooms2 ? ` for ${rooms2} rooms` : ""}, with tax</span>
                </div>
                <Link className="btn" href={roomsHref}>Choose a room</Link>
              </>
            )}
          </aside>
        </div>
      </div>
      {cheapest && (
        <div className="bar"><div><div className="sm mu">{rooms2 ? "From, a room a night" : "From, a night"}</div><div className="b" style={{ fontSize: 20 }}>{usd(price)}</div></div><Link className="btn" href={roomsHref}>Choose a room</Link></div>
      )}
    </>
  );
}
