import { and, eq, gt, lt, ne } from "drizzle-orm";
import { getDb, schema as s } from "../db";
import { AppError } from "@/lib/errors";
import { hashPassword, verifyPassword } from "./passwords";
import { hashToken, newToken } from "./tokens";

export type User = { id: number; email: string; firstName: string; lastName: string; phone: string; country: string; createdAt: number };
export const SESSION_DAYS = 14;
const publicUser = ({ id, email, firstName, lastName, phone, country, createdAt }: typeof s.users.$inferSelect): User => ({ id, email, firstName, lastName, phone, country, createdAt });

// Sign-in throttle. Held in memory, so it resets on restart and covers one server process.
const attempts = new Map<string, { n: number; until: number }>();
const MAX_ATTEMPTS = 5, WINDOW = 10 * 60_000;
const DUMMY_HASH = hashPassword("not-a-real-password");

export function register(input: { firstName: string; lastName: string; email: string; password: string }): User {
  const db = getDb();
  if (db.select().from(s.users).where(eq(s.users.email, input.email)).get())
    throw new AppError("EMAIL_TAKEN", "An account with this email already exists", 409, { email: "An account with this email already exists" });
  const { password, ...rest } = input;
  return publicUser(db.insert(s.users).values({ ...rest, passwordHash: hashPassword(password) }).returning().get());
}

export function login(email: string, password: string, now = Date.now()): User {
  const record = attempts.get(email);
  if (record && record.n >= MAX_ATTEMPTS && record.until > now)
    throw new AppError("TOO_MANY_ATTEMPTS", "Too many attempts. Wait a few minutes and try again.", 429);
  const user = getDb().select().from(s.users).where(eq(s.users.email, email)).get();
  // Verify even for unknown emails so both cases take the same time.
  const ok = verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
    attempts.set(email, { n: record && record.until > now ? record.n + 1 : 1, until: now + WINDOW });
    throw new AppError("BAD_LOGIN", "Email or password is incorrect", 401);
  }
  attempts.delete(email);
  return publicUser(user);
}

export function createSession(userId: number): string {
  const token = newToken();
  const db = getDb();
  db.delete(s.sessions).where(lt(s.sessions.expiresAt, Date.now())).run();
  db.insert(s.sessions).values({ tokenHash: hashToken(token), userId, expiresAt: Date.now() + SESSION_DAYS * 86_400_000 }).run();
  return token;
}
export function userForSession(token: string | undefined): User | null {
  if (!token) return null;
  const row = getDb().select().from(s.sessions).innerJoin(s.users, eq(s.users.id, s.sessions.userId))
    .where(and(eq(s.sessions.tokenHash, hashToken(token)), gt(s.sessions.expiresAt, Date.now()))).get();
  return row ? publicUser(row.users) : null;
}
export function destroySession(token: string | undefined) {
  if (token) getDb().delete(s.sessions).where(eq(s.sessions.tokenHash, hashToken(token))).run();
}

export function updateProfile(userId: number, input: { firstName: string; lastName: string; email: string; phone: string; country: string }): User {
  const db = getDb();
  if (db.select().from(s.users).where(and(eq(s.users.email, input.email), ne(s.users.id, userId))).get())
    throw new AppError("EMAIL_TAKEN", "Another account uses this email", 409, { email: "Another account uses this email" });
  return publicUser(db.update(s.users).set(input).where(eq(s.users.id, userId)).returning().get());
}
export function changePassword(userId: number, current: string, next: string, keepToken: string) {
  const db = getDb();
  const user = db.select().from(s.users).where(eq(s.users.id, userId)).get()!;
  if (!verifyPassword(current, user.passwordHash))
    throw new AppError("BAD_PASSWORD", "Current password is incorrect", 400, { current: "Current password is incorrect" });
  db.update(s.users).set({ passwordHash: hashPassword(next) }).where(eq(s.users.id, userId)).run();
  db.delete(s.sessions).where(and(eq(s.sessions.userId, userId), ne(s.sessions.tokenHash, hashToken(keepToken)))).run();
}
