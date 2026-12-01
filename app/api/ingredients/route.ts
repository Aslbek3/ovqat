import { ok, withActor } from "@/lib/api";
import { prisma } from "@/lib/db";

export const GET = withActor(async () => {
  const rows = await prisma.ingredient.findMany({ orderBy: { sort: "asc" } });
  return ok(rows.map(({ id, name, emoji }) => ({ id, name, emoji })));
});
