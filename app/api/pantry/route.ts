import { body, ok, withActor } from "@/lib/api";
import { getPantry, setPantry } from "@/lib/services/pantry";

export const GET = withActor(async (_req, actor) => ok(await getPantry(actor)));

/** { ids } — uydagi mahsulotlar ro'yxatini almashtirish (oshpaz) */
export const PUT = withActor(async (request, actor) => {
  const b = await body<{ ids?: unknown }>(request);
  return ok(await setPantry(actor, b.ids));
});