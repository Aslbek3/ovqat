import { body, ok, withUser } from "@/lib/api";
import { createGroup } from "@/lib/services/groups";

/** Oila yaratish */
export const POST = withUser(async (request, user) => {
  const b = await body<{ name?: unknown }>(request);
  const { group, migrated } = await createGroup(user, b.name);
  return ok({ id: group.id, name: group.name, code: group.code, migrated }, 201);
});
