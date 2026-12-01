import { ok, withActor } from "@/lib/api";
import { monthStats } from "@/lib/services/stats";

export const GET = withActor(async (request, actor) => ok(await monthStats(actor, new URL(request.url).searchParams.get("month"))));
