import { body, idParam, ok, withActor } from "@/lib/api";
import { HttpError } from "@/lib/auth";
import { deleteExtra, setExtraPref } from "@/lib/services/extras";

/** { isFavorite?, isHidden? } — mening belgilarim (har a'zo) */
export const PATCH = withActor(async (request, actor, ctx) => {
  const id = await idParam(ctx);
  const b = await body<{ isFavorite?: unknown; isHidden?: unknown }>(request);
  const flags: { isFavorite?: boolean; isHidden?: boolean } = {};
  if (typeof b.isFavorite === "boolean") flags.isFavorite = b.isFavorite;
  if (typeof b.isHidden === "boolean") flags.isHidden = b.isHidden;
  if (Object.keys(flags).length === 0) throw new HttpError(400, "O'zgartirish yo'q");
  return ok(await setExtraPref(actor, id, flags));
});

/** Oilaning o'z qo'shimchasini o'chirish (oshpaz) */
export const DELETE = withActor(async (_request, actor, ctx) => {
  await deleteExtra(actor, await idParam(ctx));
  return ok();
});
