import { body, requireUser, route } from "@/server/http";
import { DRAFT_COOKIE } from "@/server/session";
import { pay } from "@/server/services/bookings";
import { paySchema } from "@/lib/schemas";

export const POST = route(async (req, { params }) => {
  const user = await requireUser();
  const out = pay(user.id, (await params).reference, await body(req, paySchema), req.cookies.get(DRAFT_COOKIE)?.value);
  return { status: out.status, reference: out.booking.reference };
});
