import { body, ok, withActor } from "@/lib/api";
import { pickDish } from "@/lib/pick";
import { parsePickRequest } from "@/lib/pick-core";

export const POST = withActor(async (request, actor) => ok(await pickDish(actor, parsePickRequest(await body(request)))));
