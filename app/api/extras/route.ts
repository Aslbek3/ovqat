import { body, ok, withActor } from "@/lib/api";
import { createExtra, listExtras } from "@/lib/services/extras";

/** ?kind=ichimlik|meva|desert — katalog + oilaning o'zi (ExtraDTO[]) */
export const GET = withActor(async (request, actor) => ok(await listExtras(actor, new URL(request.url).searchParams.get("kind"))));

/** { kind, name, season?, priceLevel?, emoji?, ingredients?: [{name, amount, unit}] } — oshpaz, faqat oila ichida */
export const POST = withActor(async (request, actor) => ok(await createExtra(actor, await body(request)), 201));
