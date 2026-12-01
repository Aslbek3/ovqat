import { body, ok, withActor } from "@/lib/api";
import { HttpError } from "@/lib/auth";
import { consumeForDish, getPantry } from "@/lib/services/pantry";

/** { dishId } — ovqat masalliqlarini uydagi ro'yxatdan olib tashlash (oshpaz) */
export const POST = withActor(async (request, actor) => {
  const b = await body<{ dishId?: unknown }>(request);
  const dishId = Number(b.dishId);
  if (!Number.isInteger(dishId)) throw new HttpError(400, "Ovqatni tanlang");
  const removed = await consumeForDish(actor, dishId);
  return ok({ removed, pantry: await getPantry(actor) });
});