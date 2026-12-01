import { body, ok, withActor } from "@/lib/api";
import { getGroup, leaveGroup, regenerateCode, renameGroup } from "@/lib/services/groups";

export const GET = withActor(async (_req, actor) => ok(await getGroup(actor)));

/** { name } — nomni o'zgartirish; { regenerateCode: true } — kodni yangilash (faqat owner) */
export const PATCH = withActor(async (request, actor) => {
  const b = await body<{ name?: unknown; regenerateCode?: unknown }>(request);
  if (b.regenerateCode === true) await regenerateCode(actor);
  if (b.name !== undefined) await renameGroup(actor, b.name);
  return ok(await getGroup(actor));
});

/** Oiladan chiqish */
export const DELETE = withActor(async (_req, actor) => ok(await leaveGroup(actor)));
