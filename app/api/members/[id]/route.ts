import { body, idParam, ok, withActor } from "@/lib/api";
import { getGroup, kickMember, setMemberRole } from "@/lib/services/groups";

/** { role: "oshpaz" | "azo" } — faqat owner */
export const PATCH = withActor(async (request, actor, ctx) => {
  const b = await body<{ role?: unknown }>(request);
  await setMemberRole(actor, await idParam(ctx), b.role);
  return ok(await getGroup(actor));
});

/** A'zoni chiqarib yuborish — faqat owner */
export const DELETE = withActor(async (_req, actor, ctx) => {
  await kickMember(actor, await idParam(ctx));
  return ok(await getGroup(actor));
});
