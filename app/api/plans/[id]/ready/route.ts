import { background, idParam, ok, withActor } from "@/lib/api";
import { notifyReady } from "@/lib/notify";
import { markReady } from "@/lib/services/plans";
import { pantryOverlap } from "@/lib/services/pantry";

/** "Ovqat tayyor 🍽" */
export const POST = withActor(async (_req, actor, ctx) => {
  const plan = await markReady(actor, await idParam(ctx));
  background(() => notifyReady(plan.id, actor.memberId));
  // Taklif: shu ovqat masalliqlarini uydagi ro'yxatdan olib tashlash (oshpaz tugma bosadi, majburiy emas)
  return ok({ ...plan, pantryOverlap: await pantryOverlap(actor, plan.dishId) });
});