import { route } from "@/server/http";
import { hotelBySlug, roomOffers } from "@/server/services/catalog";
import { AppError } from "@/lib/errors";
import { stayProblems } from "@/lib/schemas";

export const GET = route(async (req, { params }) => {
  const hotel = hotelBySlug((await params).slug);
  if (!hotel) throw new AppError("NOT_FOUND", "That hotel is no longer listed", 404);
  const checkIn = req.nextUrl.searchParams.get("checkIn") ?? "", checkOut = req.nextUrl.searchParams.get("checkOut") ?? "";
  const problems = stayProblems(checkIn, checkOut, hotel.city.timezone);
  if (Object.keys(problems).length) throw new AppError("INVALID_STAY", Object.values(problems)[0], 400, problems);
  return {
    rooms: roomOffers(hotel, checkIn, checkOut).map((t) => ({
      id: t.id, name: t.name, capacity: t.capacity, free: t.free, rates: t.offers.map((o) => ({ id: o.rate.id, name: o.rate.name, quote: o.quote })),
    })),
  };
});
