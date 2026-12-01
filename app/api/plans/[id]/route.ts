import { idParam, ok, withActor } from "@/lib/api";
import { deletePlan } from "@/lib/services/plans";

export const DELETE = withActor(async (_req, actor, ctx) => {
  await deletePlan(actor, await idParam(ctx));
  return ok();
});