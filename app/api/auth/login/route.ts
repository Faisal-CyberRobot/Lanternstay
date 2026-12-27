import { NextResponse } from "next/server";
import { body, route } from "@/server/http";
import { DRAFT_COOKIE, SESSION_COOKIE, cookieOptions } from "@/server/session";
import { SESSION_DAYS, createSession, login } from "@/server/services/auth";
import { forgetOtherGuest } from "@/server/services/drafts";
import { loginSchema } from "@/lib/schemas";

export const POST = route(async (req) => {
  const { email, password } = await body(req, loginSchema);
  const user = login(email, password);
  forgetOtherGuest(req.cookies.get(DRAFT_COOKIE)?.value, user.id);
  const res = NextResponse.json({ user });
  res.cookies.set(SESSION_COOKIE, createSession(user.id), cookieOptions(SESSION_DAYS * 86400));
  return res;
});
