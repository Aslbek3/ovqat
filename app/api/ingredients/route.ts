import { connection } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  await connection();
  const rows = await prisma.ingredient.findMany({ orderBy: { sort: "asc" } });
  return Response.json(rows.map(({ id, name, emoji }) => ({ id, name, emoji })));
}
