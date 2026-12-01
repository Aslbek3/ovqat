import { background, idParam, ok, withActor } from "@/lib/api";
import { notifyReady } from "@/lib/notify";
import { markReady } from "@/lib/services/plans";

/** "Ovqat tayyor 🍽" */
export const POST = withActor(async (_req, actor, ctx) => {
  const plan = await markReady(actor, await idParam(ctx));
  background(() => notifyReady(plan.id, actor.memberId));
  return ok(plan);
});