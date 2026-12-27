import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { DRAFT_COOKIE, SESSION_COOKIE } from "@/server/session";
import { destroySession } from "@/server/services/auth";
import { clearDraft } from "@/server/services/drafts";

export const POST = route((req) => {
  destroySession(req.cookies.get(SESSION_COOKIE)?.value);
  // The unfinished booking holds guest details, so it goes too (shared computers).
  clearDraft(req.cookies.get(DRAFT_COOKIE)?.value);
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  res.cookies.delete(DRAFT_COOKIE);
  return res;
});
