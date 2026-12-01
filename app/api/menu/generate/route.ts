import { body, ok, withActor } from "@/lib/api";
import { generateWeekMenu } from "@/lib/pick";

/** { meal, start? } → 7 kunlik menyu (oshpaz) */
export const POST = withActor(async (request, actor) => {
  const b = await body<{ meal?: unknown; start?: unknown }>(request);
  return ok(await generateWeekMenu(actor, String(b.meal ?? "kechki"), typeof b.start === "string" ? b.start : undefined));
});
