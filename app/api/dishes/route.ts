import { body, ok, withActor } from "@/lib/api";
import { createDish, listDishes, type Scope } from "@/lib/services/dishes";

const scopeOf = (request: Request): Scope => (new URL(request.url).searchParams.get("scope") === "catalog" ? "catalog" : "group");

/** ?scope=catalog — umumiy katalog (faqat superadmin) */
export const GET = withActor(async (request, actor) => ok(await listDishes(actor, scopeOf(request))));

export const POST = withActor(async (request, actor) => ok(await createDish(actor, await body(request), scopeOf(request)), 201));
