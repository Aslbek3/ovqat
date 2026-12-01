import { prisma } from "@/lib/db";
import { isNotFound } from "@/lib/dishes";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/history/[id]">) {
  const id = Number((await ctx.params).id);
  try {
    await prisma.history.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (e) {
    if (isNotFound(e)) return Response.json({ error: "Yozuv topilmadi" }, { status: 404 });
    throw e;
  }
}
