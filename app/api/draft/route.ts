import { NextResponse } from "next/server";
import { z } from "zod";
import { body, route } from "@/server/http";
import { DRAFT_COOKIE, cookieOptions } from "@/server/session";
import { DRAFT_HOURS, acceptPrice, getDraft, saveDraft } from "@/server/services/drafts";
import { draftSchema } from "@/lib/schemas";

export const GET = route((req) => {
  const d = getDraft(req.cookies.get(DRAFT_COOKIE)?.value);
  return { draft: d && { hotel: d.hotel.slug, checkIn: d.checkIn, checkOut: d.checkOut, guests: d.guests, quantity: d.quantity, totalCents: d.quote.totalCents, hasGuest: !!d.guest } };
});
export const PUT = route(async (req) => {
  const token = saveDraft(req.cookies.get(DRAFT_COOKIE)?.value, await body(req, draftSchema));
  const res = NextResponse.json({ ok: true });
  res.cookies.set(DRAFT_COOKIE, token, cookieOptions(DRAFT_HOURS * 3600));
  return res;
});
export const PATCH = route(async (req) => {
  const { acceptTotalCents } = await body(req, z.object({ acceptTotalCents: z.number().int() }));
  acceptPrice(req.cookies.get(DRAFT_COOKIE)?.value, acceptTotalCents);
});
