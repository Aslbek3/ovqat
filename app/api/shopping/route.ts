import { body, ok, withActor } from "@/lib/api";
import { addShoppingManual, clearBought, getShopping, markBought, removeShoppingItems } from "@/lib/services/shopping";

export const GET = withActor(async (_req, actor) => ok(await getShopping(actor)));

/** Qo'lda qo'shish: { name, amount?, unit? } (oshpaz) */
export const POST = withActor(async (request, actor) => {
  await addShoppingManual(actor, await body(request));
  return ok(await getShopping(actor), 201);
});

/** "Olindi": { ids, bought } (hamma a'zo) */
export const PATCH = withActor(async (request, actor) => {
  const b = await body<{ ids?: unknown; bought?: unknown }>(request);
  await markBought(actor, b.ids, b.bought);
  return ok(await getShopping(actor));
});

/** { clearBought: true } — olinganlarni tozalash; { ids } — qatorlarni o'chirish (oshpaz) */
export const DELETE = withActor(async (request, actor) => {
  const b = await body<{ ids?: unknown; clearBought?: unknown }>(request);
  if (b.clearBought === true) await clearBought(actor);
  else await removeShoppingItems(actor, b.ids);
  return ok(await getShopping(actor));
});
