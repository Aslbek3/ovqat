// Telegram ID bo'yicha oila a'zosini topish (API ham, bot ham shuni ishlatadi)
import { prisma } from "./db";
import { env } from "./env";
import type { Actor } from "./access";

export async function actorForTelegramId(telegramId: string, groupId?: number | null): Promise<Actor | null> {
  const member = await prisma.member.findFirst({
    where: { telegramId, ...(groupId && Number.isInteger(groupId) && groupId > 0 ? { groupId } : {}) },
    orderBy: { id: "asc" },
  });
  if (!member) return null;
  return {
    memberId: member.id,
    groupId: member.groupId,
    telegramId: member.telegramId,
    name: member.name,
    role: member.role === "oshpaz" ? "oshpaz" : "azo",
    isOwner: member.isOwner,
    isSuper: env.superadminId !== "" && member.telegramId === env.superadminId,
  };
}