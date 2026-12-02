// Bot xabarlari. Qoidalar:
//  - o'zgarishni qilgan odamning o'ziga yuborilmaydi;
//  - 22:00–07:00 (Toshkent) oralig'ida yuborilmaydi;
//  - sozlama: all = hammasi, today = faqat reja va "tayyor", off = hech narsa;
//  - "xohlayman" va yangi a'zo — faqat oshpazlarga (sozlamasi "all" bo'lganlarga).
import { prisma } from "./db";
import { callBot } from "./bot";
import { openKeyboard, newMemberMessage, planMessage, readyMessage, voteKeyboard, wishMessage } from "./bot-format";
import { addDays, dayKey, isQuietHour } from "./dates";
import { env, openAppLink } from "./env";
import type { MealKey } from "./constants";

type Kind = "plan" | "ready" | "cooks";

async function recipients(groupId: number, kind: Kind, exceptMemberId: number | null) {
  const members = await prisma.member.findMany({ where: { groupId, notify: { not: "off" } } });
  return members.filter((m) => {
    if (m.id === exceptMemberId) return false;
    if (kind === "cooks") return m.role === "oshpaz" && m.notify === "all";
    return m.notify === "all" || m.notify === "today";
  });
}

async function sendAll(members: { telegramId: string }[], text: string, markup?: unknown) {
  await Promise.all(
    members.map((m) =>
      callBot("sendMessage", { chat_id: m.telegramId, text, ...(markup ? { reply_markup: markup } : {}) }).catch((e) =>
        // Foydalanuvchi botni bloklagan yoki ruxsat bermagan bo'lishi mumkin — ilova ishlayveradi
        console.warn(`[notify] ${m.telegramId}: ${(e as Error).message}`),
      ),
    ),
  );
}

/** a) Reja belgilandi yoki o'zgardi (faqat bugun va ertangi kun uchun) */
export async function notifyPlan(planId: number, kind: "new" | "changed", actorMemberId: number, now = new Date()) {
  if (isQuietHour(now)) return;
  const plan = await prisma.plan.findUnique({ where: { id: planId }, include: { cook: { select: { name: true } }, votes: true, drink: { select: { name: true } }, fruit: { select: { name: true } }, dessert: { select: { name: true } }, group: { select: { name: true } } } });
  if (!plan) return;
  const today = dayKey(now);
  if (plan.date !== today && plan.date !== addDays(today, 1)) return;
  const to = await recipients(plan.groupId, "plan", actorMemberId);
  const text = planMessage(
    {
      date: plan.date,
      meal: plan.meal as MealKey,
      dishName: plan.dishName,
      cookName: plan.cook?.name ?? null,
      drinkName: plan.drink?.name,
      fruitName: plan.fruit?.name,
      dessertName: plan.dessert?.name,
      groupName: plan.group.name,
    },
    kind,
    now,
  );
  const up = plan.votes.filter((v) => v.value === 1).length;
  const down = plan.votes.filter((v) => v.value === -1).length;
  await sendAll(to, text, voteKeyboard(plan.id, up, down, env.botUsername ? openAppLink() : null));
}

/** b) "Ovqat tayyor 🍽 Dasturxonga!" */
export async function notifyReady(planId: number, actorMemberId: number, now = new Date()) {
  if (isQuietHour(now)) return;
  const plan = await prisma.plan.findUnique({ where: { id: planId } });
  if (!plan) return;
  const to = await recipients(plan.groupId, "ready", actorMemberId);
  await sendAll(to, readyMessage(plan.dishName), env.botUsername ? { inline_keyboard: [[{ text: "🍽 Ochish", url: openAppLink() }]] } : undefined);
}

/** c) Yangi "xohlayman" so'rovi — oshpazlarga */
export async function notifyWish(groupId: number, dishName: string, actorMemberId: number, now = new Date()) {
  if (isQuietHour(now)) return;
  const actor = await prisma.member.findUnique({ where: { id: actorMemberId } });
  if (!actor) return;
  await sendAll(await recipients(groupId, "cooks", actorMemberId), wishMessage(actor.name, dishName));
}

/** c) Yangi a'zo — oshpazlarga */
export async function notifyNewMember(groupId: number, newMemberId: number, now = new Date()) {
  if (isQuietHour(now)) return;
  const m = await prisma.member.findUnique({ where: { id: newMemberId } });
  if (!m) return;
  await sendAll(await recipients(groupId, "cooks", newMemberId), newMemberMessage(m.name));
}

export { openKeyboard };
