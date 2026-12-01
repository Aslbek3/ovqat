import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { dayKey } from "@/lib/dates";
import { toDTO } from "@/lib/dishes";

/** Bugun (Toshkent vaqti) "Shuni qilaman" bosilgan oxirgi ovqat */
export async function GET() {
  await connection();
  const now = new Date();
  const rows = await prisma.history.findMany({
    where: { cookedAt: { gte: new Date(now.getTime() - 30 * 3600e3) } },
    orderBy: { cookedAt: "desc" },
    include: { dish: { include: { ingredients: true } } },
  });
  const today = rows.find((r) => dayKey(r.cookedAt) === dayKey(now));
  if (!today) return Response.json({ entry: null });
  return Response.json({
    entry: {
      id: today.id,
      dishName: today.dishName,
      cookedAt: today.cookedAt.toISOString(),
      dish: today.dish ? toDTO(today.dish) : null,
    },
  });
}
