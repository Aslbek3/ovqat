import { ok, withActor } from "@/lib/api";
import { listHistory } from "@/lib/services/stats";

/** Tarix faqat "Ovqat tayyor" bilan yoziladi — to'g'ridan-to'g'ri qo'shib bo'lmaydi */
export const GET = withActor(async (_req, actor) => ok(await listHistory(actor)));
