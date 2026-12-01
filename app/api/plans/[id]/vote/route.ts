import { body, idParam, ok, withActor } from "@/lib/api";
import { castVote } from "@/lib/services/plans";

/** { value: 1 | -1 } — 👍/👎 (qayta bossa bekor qilinadi) */
export const POST = withActor(async (request, actor, ctx) => {
  const b = await body<{ value?: unknown }>(request);
  return ok(await castVote(actor, await idParam(ctx), Number(b.value)));
});