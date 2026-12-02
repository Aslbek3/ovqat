import { ok, withActor } from "@/lib/api";
import { planShareText, weekShareText } from "@/lib/services/share";

/** ?planId=N yoki ?week=YYYY-MM-DD&meal=kechki → { text } (zaxira: nusxalash / t.me/share) */
export const GET = withActor(async (request, actor) => {
  const q = new URL(request.url).searchParams;
  const s = q.get("planId") ? await planShareText(actor, q.get("planId")) : await weekShareText(actor, q.get("week"), q.get("meal"));
  return ok({ text: s.text });
});
