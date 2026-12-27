import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodType } from "zod";
import { AppError } from "@/lib/errors";
import { currentUser } from "./session";

type Context = { params: Promise<Record<string, string>> };

const fail = (status: number, code: string, message: string, fields?: Record<string, string>) =>
  NextResponse.json({ error: { code, message, fields } }, { status });

/** Gives every route the same error shape and blocks cross-site writes. */
export function route(handler: (req: NextRequest, ctx: Context) => Promise<unknown> | unknown) {
  return async (req: NextRequest, ctx: Context) => {
    try {
      if (req.method !== "GET") {
        const origin = req.headers.get("origin");
        if (origin && (!URL.canParse(origin) || new URL(origin).host !== req.headers.get("host"))) return fail(403, "FORBIDDEN", "Request refused");
        if (!req.headers.get("content-type")?.includes("application/json")) return fail(415, "BAD_REQUEST", "Send JSON");
      }
      const result = await handler(req, ctx);
      return result instanceof Response ? result : NextResponse.json(result ?? { ok: true });
    } catch (e) {
      if (e instanceof AppError) return fail(e.status, e.code, e.message, e.fields);
      if (e instanceof ZodError) {
        const fields: Record<string, string> = {};
        for (const issue of e.issues) fields[issue.path.join(".")] ??= issue.message;
        return fail(400, "INVALID_INPUT", Object.values(fields)[0] ?? "Check the form", fields);
      }
      console.error("API error:", e instanceof Error ? e.message : e); // never log request bodies
      return fail(500, "SERVER_ERROR", "Something went wrong on our side. Please try again.");
    }
  };
}
export async function body<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  let json: unknown;
  try { json = await req.json(); } catch { throw new AppError("BAD_REQUEST", "Send JSON"); }
  return schema.parse(json);
}
export async function requireUser() {
  const user = await currentUser();
  if (!user) throw new AppError("SIGNED_OUT", "Please sign in to continue", 401);
  return user;
}
