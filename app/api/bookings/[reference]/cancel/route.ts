import { requireUser, route } from "@/server/http";
import { cancel } from "@/server/services/bookings";

export const POST = route(async (_req, { params }) => {
  const user = await requireUser();
  return { status: cancel(user.id, (await params).reference).status };
});
