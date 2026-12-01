import { connection } from "next/server";
import { prisma } from "@/lib/db";
import type { HistoryDTO } from "@/lib/constants";

export async function GET() {
  await connection();
  const rows = await prisma.history.findMany({ orderBy: { cookedAt: "desc" }, take: 500 });
  const data: HistoryDTO[] = rows.map((r) => ({
    id: r.id,
    dishId: r.dishId,
    dishName: r.dishName,
    cookedAt: r.cookedAt.toISOString(),
  }));
  return Response.json(data);
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { dishId?: unknown } | null;
  const dishId = Number(body?.dishId);
  const dish = Number.isInteger(dishId) ? await prisma.dish.findUnique({ where: { id: dishId } }) : null;
  if (!dish) return Response.json({ error: "Ovqat topilmadi" }, { status: 404 });
  const row = await prisma.history.create({ data: { dishId: dish.id, dishName: dish.name } });
  return Response.json({ id: row.id }, { status: 201 });
}
