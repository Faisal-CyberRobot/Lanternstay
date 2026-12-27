import { body, requireUser, route } from "@/server/http";
import { DRAFT_COOKIE } from "@/server/session";
import { saveGuest } from "@/server/services/drafts";
import { guestSchema } from "@/lib/schemas";

export const PUT = route(async (req) => {
  const user = await requireUser();
  saveGuest(req.cookies.get(DRAFT_COOKIE)?.value, user.id, await body(req, guestSchema));
});
