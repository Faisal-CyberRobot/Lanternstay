import { NextResponse } from "next/server";
import { body, route } from "@/server/http";
import { DRAFT_COOKIE, SESSION_COOKIE, cookieOptions } from "@/server/session";
import { SESSION_DAYS, createSession, register } from "@/server/services/auth";
import { forgetOtherGuest } from "@/server/services/drafts";
import { registerSchema } from "@/lib/schemas";

export const POST = route(async (req) => {
  const user = register(await body(req, registerSchema));
  forgetOtherGuest(req.cookies.get(DRAFT_COOKIE)?.value, user.id);
  const res = NextResponse.json({ user });
  res.cookies.set(SESSION_COOKIE, createSession(user.id), cookieOptions(SESSION_DAYS * 86400));
  return res;
});
