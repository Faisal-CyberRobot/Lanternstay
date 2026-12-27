import { body, requireUser, route } from "@/server/http";
import { SESSION_COOKIE } from "@/server/session";
import { changePassword } from "@/server/services/auth";
import { passwordSchema } from "@/lib/schemas";

export const POST = route(async (req) => {
  const user = await requireUser();
  const { current, next } = await body(req, passwordSchema);
  changePassword(user.id, current, next, req.cookies.get(SESSION_COOKIE)!.value);
});
