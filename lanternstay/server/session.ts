import { cookies } from "next/headers";
import { userForSession } from "./services/auth";

export const SESSION_COOKIE = "ls_session";
export const DRAFT_COOKIE = "ls_draft";

export const cookieOptions = (maxAgeSeconds: number) => ({
  httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: maxAgeSeconds,
  secure: process.env.NODE_ENV === "production" && process.env.SECURE_COOKIES !== "false",
});
export async function currentUser() {
  return userForSession((await cookies()).get(SESSION_COOKIE)?.value);
}
export async function draftToken() {
  return (await cookies()).get(DRAFT_COOKIE)?.value;
}
