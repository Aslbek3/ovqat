import { body, idParam, ok, withActor } from "@/lib/api";
import { HttpError } from "@/lib/auth";
import { deleteDish, setPref, setVerified, updateDish, type Scope } from "@/lib/services/dishes";
import { getRecipe } from "@/lib/services/recipes";

const scopeOf = (request: Request): Scope => (new URL(request.url).searchParams.get("scope") === "catalog" ? "catalog" : "group");

export const PUT = withActor(async (request, actor, ctx) => ok(await updateDish(actor, await idParam(ctx), await body(request), scopeOf(request))));

/** { isFavorite?, isHidden? } — o'zimning belgilarim; { isVerified } — oshpaz, oila bo'yicha */
export const PATCH = withActor(async (request, actor, ctx) => {
  const id = await idParam(ctx);
  const b = await body<{ isFavorite?: unknown; isHidden?: unknown; isVerified?: unknown }>(request);
  const flags: { isFavorite?: boolean; isHidden?: boolean } = {};
  if (typeof b.isFavorite === "boolean") flags.isFavorite = b.isFavorite;
  if (typeof b.isHidden === "boolean") flags.isHidden = b.isHidden;
  const hasFlags = Object.keys(flags).length > 0;
  if (typeof b.isVerified !== "boolean" && !hasFlags) throw new HttpError(400, "O'zgartirish yo'q");
  if (typeof b.isVerified === "boolean") await setVerified(actor, id, b.isVerified);
  if (hasFlags) await setPref(actor, id, flags);
  return ok((await getRecipe(actor, id)).dish);
});

export const DELETE = withActor(async (request, actor, ctx) => {
  await deleteDish(actor, await idParam(ctx), scopeOf(request));
  return ok();
});