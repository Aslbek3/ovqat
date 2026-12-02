import { body, ok, withActor } from "@/lib/api";
import { shareWeek } from "@/lib/services/share";

/** { from?: YYYY-MM-DD, meal? } → { id } */
export const POST = withActor(async (request, actor) => {
  const b = await body<{ from?: unknown; meal?: unknown }>(request);
  return ok(await shareWeek(actor, b.from, b.meal));
});
