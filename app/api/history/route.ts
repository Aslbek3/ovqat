import { connection } from "next/server";
import { prisma } from "@/lib/db";
import type { CategoryKey, HistoryDTO } from "@/lib/constants";

export async function GET() {
  await connection();
  const rows = await prisma.history.findMany({
    orderBy: { cookedAt: "desc" },
    take: 500,
    include: { dish: { select: { category: true } } },
  });
  const data: HistoryDTO[] = rows.map((r) => ({
    id: r.id,
    dishId: r.dishId,
    dishName: r.dishName,
    category: (r.dish?.category as CategoryKey) ?? null,
    cookedAt: r.cookedAt.toISOString(),
  }));
  return Response.json(data);
}

/**
 * "Shuni qilaman".
 * body: { dishId, replaceId?, cookedAt? }
 *  - replaceId: bugungi tanlovni almashtirish ("O'zgartirish") — eski yozuv o'chiriladi va javobda qaytadi
 *  - cookedAt: "Bekor qilish"da almashtirilgan yozuvni asl vaqti bilan tiklash uchun
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const dishId = Number(body?.dishId);
  const dish = Number.isInteger(dishId) ? await prisma.dish.findUnique({ where: { id: dishId } }) : null;
  if (!dish) return Response.json({ error: "Ovqat topilmadi" }, { status: 404 });

  let cookedAt: Date | undefined;
  if (body?.cookedAt !== undefined) {
    cookedAt = new Date(String(body.cookedAt));
    if (Number.isNaN(cookedAt.getTime()) || cookedAt.getTime() > Date.now() + 60_000)
      return Response.json({ error: "Sana noto'g'ri" }, { status: 400 });
  }

  const replaceId = Number(body?.replaceId);
  const result = await prisma.$transaction(async (tx) => {
    let replaced: { dishId: number | null; cookedAt: string } | null = null;
    if (Number.isInteger(replaceId) && replaceId > 0) {
      const old = await tx.history.findUnique({ where: { id: replaceId } });
      if (old) {
        await tx.history.delete({ where: { id: old.id } });
        replaced = { dishId: old.dishId, cookedAt: old.cookedAt.toISOString() };
      }
    }
    const row = await tx.history.create({ data: { dishId: dish.id, dishName: dish.name, cookedAt } });
    return { id: row.id, replaced };
  });
  return Response.json(result, { status: 201 });
}
