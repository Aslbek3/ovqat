import { background, body, ok, withActor } from "@/lib/api";
import { HttpError } from "@/lib/auth";
import { notifyWish } from "@/lib/notify";
import { addWish, listWishes, removeWish } from "@/lib/services/shopping";

export const GET = withActor(async (_req, actor) => ok(await listWishes(actor)));

/** { dishId } — "Men buni xohlayman" */
export const POST = withActor(async (request, actor) => {
  const b = await body<{ dishId?: unknown }>(request);
  const dishId = Number(b.dishId);
  if (!Number.isInteger(dishId)) throw new HttpError(400, "Ovqatni tanlang");
  const r = await addWish(actor, dishId);
  if (r.created) background(() => notifyWish(actor.groupId, r.dishName, actor.memberId));
  return ok(await listWishes(actor), 201);
});

/** { dishId } — o'z so'rovini qaytarib olish */
export const DELETE = withActor(async (request, actor) => {
  const b = await body<{ dishId?: unknown }>(request);
  await removeWish(actor, Number(b.dishId));
  return ok(await listWishes(actor));
});
