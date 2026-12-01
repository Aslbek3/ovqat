import { background, body, ok, withActor } from "@/lib/api";
import { notifyPlan } from "@/lib/notify";
import { dayKey } from "@/lib/dates";
import { saveWeek } from "@/lib/services/plans";

/** { meal, days: [{ date, dishId }] } — har kun o'z sanasida reja bo'ladi; xabar faqat bugun uchun */
export const POST = withActor(async (request, actor) => {
  const b = await body<{ meal?: unknown; days?: unknown }>(request);
  const results = await saveWeek(actor, b.meal, b.days);
  const today = results.find((r) => r.date === dayKey(new Date()) && r.planId && r.kind !== "skipped");
  if (today) background(() => notifyPlan(today.planId!, today.kind as "new" | "changed", actor.memberId));
  return ok({ results });
});
