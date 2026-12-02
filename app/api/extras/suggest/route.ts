import { body, ok, withActor } from "@/lib/api";
import { suggestExtrasFor, type SuggestBody } from "@/lib/services/extras-suggest";

/** { dishId, meal, date?, kinds?, exclude? } — asosiy taomga mos ichimlik/meva/desert taklifi (a'zo ham chaqira oladi) */
export const POST = withActor(async (request, actor) => ok(await suggestExtrasFor(actor, await body<SuggestBody>(request))));
