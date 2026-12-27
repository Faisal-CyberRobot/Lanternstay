import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { RoomPicker } from "@/components/booking/RoomPicker";
import { Stepper } from "@/components/booking/Stepper";
import { addDays } from "@/lib/dates";
import { stayProblems } from "@/lib/schemas";
import { hotelBySlug, roomOffers } from "@/server/services/catalog";
import { getDraft } from "@/server/services/drafts";
import { draftToken } from "@/server/session";
import { stayFrom, type Query } from "@/server/stay";

export const metadata: Metadata = { title: "Choose your room" };

export default async function RoomsPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Query> }) {
  const hotel = hotelBySlug((await params).slug);
  if (!hotel) notFound();
  const stay = stayFrom(await searchParams, hotel.city.timezone);
  const q = new URLSearchParams({ checkIn: stay.checkIn, checkOut: stay.checkOut, guests: String(stay.guests) });
  if (Object.keys(stayProblems(stay.checkIn, stay.checkOut, hotel.city.timezone)).length) redirect(`/hotels/${hotel.slug}?${q}&notice=dates`);

  const draft = getDraft(await draftToken());
  const same = draft && draft.hotel.id === hotel.id && draft.checkIn === stay.checkIn && draft.checkOut === stay.checkOut;
  const rooms = roomOffers(hotel, stay.checkIn, stay.checkOut, 1, draft?.bookingId).map((t) => ({
    id: t.id, name: t.name, beds: t.beds, sizeM2: t.sizeM2, capacity: t.capacity, image: t.image, basePriceCents: t.basePriceCents, free: t.free,
    rates: t.rates.map((r) => ({ id: r.id, name: r.name, priceDeltaCents: r.priceDeltaCents, breakfast: r.breakfast, freeCancelBy: r.freeCancelDays === null ? null : addDays(stay.checkIn, -r.freeCancelDays) })),
  }));

  return (
    <>
      <Stepper step={1} roomsHref={`/hotels/${hotel.slug}/rooms?${q}`} />
      <div className="wrap" style={{ paddingTop: 16 }}><Link href={`/hotels/${hotel.slug}?${q}`} style={{ display: "inline-flex", alignItems: "center", minHeight: 44 }}>Back to hotel and dates</Link></div>
      <RoomPicker
        key={q.toString()}
        hotel={{ slug: hotel.slug, name: hotel.name, discountPct: hotel.discountPct, taxBps: hotel.city.taxBps }}
        stay={stay} rooms={rooms}
        initial={same ? { roomTypeId: draft.room.id, ratePlanId: draft.rate.id, quantity: draft.quantity } : null}
      />
    </>
  );
}
