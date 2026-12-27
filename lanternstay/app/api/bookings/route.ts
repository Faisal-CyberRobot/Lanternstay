import { body, requireUser, route } from "@/server/http";
import { DRAFT_COOKIE } from "@/server/session";
import { createHold, listBookings } from "@/server/services/bookings";
import { holdSchema } from "@/lib/schemas";

export const GET = route(async () => ({ bookings: listBookings((await requireUser()).id) }));
export const POST = route(async (req) => {
  const user = await requireUser();
  const { expectedTotalCents } = await body(req, holdSchema);
  const booking = createHold(user.id, req.cookies.get(DRAFT_COOKIE)?.value, expectedTotalCents);
  return { reference: booking.reference, holdExpiresAt: booking.holdExpiresAt };
});
