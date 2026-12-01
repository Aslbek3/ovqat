import { idParam, ok, withActor } from "@/lib/api";
import { assertCan } from "@/lib/access";
import { deleteHistory } from "@/lib/services/stats";

export const DELETE = withActor(async (_req, actor, ctx) => {
  assertCan(actor, "history.delete");
  await deleteHistory(actor, await idParam(ctx));
  return ok();
});