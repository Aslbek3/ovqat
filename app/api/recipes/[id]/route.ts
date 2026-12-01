import { body, idParam, ok, withActor } from "@/lib/api";
import type { Scope } from "@/lib/services/dishes";
import { getRecipe, revertRecipe, saveRecipe } from "@/lib/services/recipes";

const scopeOf = (request: Request): Scope => (new URL(request.url).searchParams.get("scope") === "catalog" ? "catalog" : "group");

export const GET = withActor(async (request, actor, ctx) => ok(await getRecipe(actor, await idParam(ctx), scopeOf(request))));

/** Retseptni to'liq almashtiradi. Katalog taomida — shu oila uchun nusxa (override) yaratiladi. */
export const PUT = withActor(async (request, actor, ctx) => ok(await saveRecipe(actor, await idParam(ctx), await body(request), scopeOf(request))));

/** Asl (katalog) retseptiga qaytarish */
export const DELETE = withActor(async (_req, actor, ctx) => ok(await revertRecipe(actor, await idParam(ctx))));