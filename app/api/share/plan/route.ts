import { body, ok, withActor } from "@/lib/api";
import { sharePlan } from "@/lib/services/share";

/** { planId } → { id } (savePreparedInlineMessage) */
export const POST = withActor(async (request, actor) => ok(await sharePlan(actor, (await body<{ planId?: unknown }>(request)).planId)));
