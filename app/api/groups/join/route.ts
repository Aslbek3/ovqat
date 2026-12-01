import { background, body, ok, withUser } from "@/lib/api";
import { joinByCode, previewGroup } from "@/lib/services/groups";
import { notifyNewMember } from "@/lib/notify";

/** Kod bilan qo'shilish */
export const POST = withUser(async (request, user) => {
  const b = await body<{ code?: unknown }>(request);
  const { group, member, already } = await joinByCode(user, b.code);
  if (!already) background(() => notifyNewMember(group.id, member.id));
  return ok({ id: group.id, name: group.name, already });
});

/** Qo'shilishdan oldin: "[Oila nomi]ga qo'shilasizmi?" */
export const GET = withUser(async (request) => {
  return ok(await previewGroup(new URL(request.url).searchParams.get("code")));
});
