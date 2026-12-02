import { background, body, ok, withActor } from "@/lib/api";
import { notifyPlan } from "@/lib/notify";
import { listPlans, setPlan } from "@/lib/services/plans";

export const GET = withActor(async (request, actor) => {
  const q = new URL(request.url).searchParams;
  return ok(await listPlans(actor, q.get("from"), q.get("to")));
});

/** { date, meal, dishId, cookId?, people?, drinkId?, fruitId?, dessertId? } — belgilash yoki o'zgartirish (oshpaz) */
export const POST = withActor(async (request, actor) => {
  const r = await setPlan(actor, await body(request));
  background(() => notifyPlan(r.plan.id, r.kind, actor.memberId));
  return ok(r, 201);
});
