import { body, ok, withActor } from "@/lib/api";
import { setNotify, setWriteAccess } from "@/lib/services/groups";

/** { notify: "all"|"today"|"off" } va/yoki { writeAccess: boolean } */
export const PATCH = withActor(async (request, actor) => {
  const b = await body<{ notify?: unknown; writeAccess?: unknown }>(request);
  if (b.notify !== undefined) await setNotify(actor, b.notify);
  if (b.writeAccess !== undefined) await setWriteAccess(actor, b.writeAccess);
  return ok();
});
