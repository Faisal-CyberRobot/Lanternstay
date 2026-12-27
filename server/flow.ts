import type { Draft } from "./services/drafts";
import type { Stay } from "@/components/booking/Summary";

export const roomsHref = (d: Draft) => `/hotels/${d.hotel.slug}/rooms?${new URLSearchParams({ checkIn: d.checkIn, checkOut: d.checkOut, guests: String(d.guests) })}`;
export const datesHref = (d: Draft) => `/hotels/${d.hotel.slug}?notice=dates`;
export const summaryOf = (d: Draft): Stay => ({
  hotelName: d.hotel.name, city: `${d.hotel.area}, ${d.hotel.city.name}`, image: d.room.image, checkIn: d.checkIn, checkOut: d.checkOut,
  roomName: d.room.name, rateName: d.rate.name, guests: d.guests, quote: d.quote,
});
