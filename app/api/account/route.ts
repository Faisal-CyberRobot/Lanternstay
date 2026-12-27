import { body, requireUser, route } from "@/server/http";
import { updateProfile } from "@/server/services/auth";
import { profileSchema } from "@/lib/schemas";

export const GET = route(async () => ({ user: await requireUser() }));
export const PATCH = route(async (req) => {
  const user = await requireUser();
  return { user: updateProfile(user.id, await body(req, profileSchema)) };
});
