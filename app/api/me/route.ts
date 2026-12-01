import { actorFor, ok, withUser } from "@/lib/api";
import { getMe } from "@/lib/services/groups";

export const GET = withUser(async (request, user) => {
  const actor = await actorFor(user, request.headers.get("x-group-id"));
  return ok(await getMe(user, actor));
});
