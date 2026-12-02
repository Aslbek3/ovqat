// Ulashish: menyu matnini shablondan yasab, Telegram'da "tayyor xabar" (PreparedInlineMessage) sifatida saqlash.
//
// Telegram hujjatlaridan TEKSHIRILGAN faktlar (core.telegram.org/bots/api, /bots/webapps):
//  - savePreparedInlineMessage(user_id: Integer [majburiy], result: InlineQueryResult [majburiy],
//    allow_user_chats / allow_bot_chats / allow_group_chats / allow_channel_chats: Boolean [ixtiyoriy])
//    -> PreparedInlineMessage { id: String, expiration_date: Integer (unix) }; muddati o'tgani ishlatilmaydi.
//  - InlineQueryResultArticle: type="article", id (1-64 bayt), title, input_message_content, reply_markup? (inline klaviatura).
//  - InputTextMessageContent: message_text (1-4096 belgi), parse_mode?, link_preview_options?.
//  - Mini App tomonida: Telegram.WebApp.shareMessage(msg_id[, callback]) — Bot API 8.0+ (callback(boolean));
//    hodisalar: shareMessageSent (parametrsiz), shareMessageFailed ({error: UNSUPPORTED|MESSAGE_EXPIRED|
//    MESSAGE_SEND_FAILED|USER_DECLINED|UNKNOWN_ERROR}); tekshirish: WebApp.isVersionAtLeast("8.0").
//  - "Ochish" tugmasi: url = t.me/<bot>/<app> havolasi (inline xabarda web_app tugmasiga tayanmaymiz).
import { prisma } from "../db";
import { callBot } from "../bot";
import { HttpError } from "../auth";
import type { Actor } from "../access";
import { MEALS, type MealKey } from "../constants";
import { addDays, dayKey, isDateKey } from "../dates";
import { env, openAppLink } from "../env";
import { planTemplate, weekTemplate } from "../menu-message";

const isMeal = (m: unknown): m is MealKey => MEALS.some((x) => x.key === m);
const extraInclude = { drink: { select: { name: true } }, fruit: { select: { name: true } }, dessert: { select: { name: true } } } as const;

async function groupName(groupId: number) {
  return (await prisma.group.findUnique({ where: { id: groupId }, select: { name: true } }))?.name ?? "";
}

/** Bitta reja matni (faqat o'z oilasining rejasi, aks holda 404) */
export async function planShareText(actor: Pick<Actor, "groupId">, planId: unknown) {
  const id = Number(planId);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, "Noto'g'ri reja");
  const p = await prisma.plan.findFirst({ where: { id, groupId: actor.groupId }, include: { cook: { select: { name: true } }, ...extraInclude } });
  if (!p) throw new HttpError(404, "Reja topilmadi");
  const text = planTemplate({
    date: p.date,
    meal: p.meal as MealKey,
    dishName: p.dishName,
    cookName: p.cook?.name,
    drinkName: p.drink?.name,
    fruitName: p.fruit?.name,
    dessertName: p.dessert?.name,
    groupName: await groupName(actor.groupId),
  });
  return { text, title: p.dishName };
}

/** `from` dan boshlab 7 kunlik menyu (bitta mahal; standart — kechki) */
export async function weekShareText(actor: Pick<Actor, "groupId">, from?: unknown, meal?: unknown) {
  if (from != null && from !== "" && !isDateKey(from)) throw new HttpError(400, "Sana noto'g'ri");
  if (meal != null && meal !== "" && !isMeal(meal)) throw new HttpError(400, "Mahal noto'g'ri");
  const start = isDateKey(from) ? from : dayKey(new Date());
  const m: MealKey = isMeal(meal) ? meal : "kechki";
  const dates = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const rows = await prisma.plan.findMany({ where: { groupId: actor.groupId, meal: m, date: { in: dates } }, include: extraInclude });
  const byDate = new Map(rows.map((r) => [r.date, r]));
  const text = weekTemplate({
    groupName: await groupName(actor.groupId),
    meal: m,
    days: dates.map((date) => {
      const r = byDate.get(date);
      return { date, dishName: r?.dishName, drinkName: r?.drink?.name, fruitName: r?.fruit?.name, dessertName: r?.dessert?.name };
    }),
  });
  return { text, title: "Haftalik menyu" };
}

/** Telegram'da tayyor xabarni saqlaydi → Mini App `shareMessage(id)` ga beriladi */
export async function savePrepared(actor: Pick<Actor, "telegramId">, share: { text: string; title: string }): Promise<{ id: string }> {
  const userId = Number(actor.telegramId);
  if (!Number.isSafeInteger(userId) || userId <= 0) throw new HttpError(400, "Telegram foydalanuvchisi aniqlanmadi");
  const open = env.botUsername ? openAppLink() : null;
  const result = {
    type: "article",
    id: `menu-${Date.now().toString(36)}`,
    title: share.title.slice(0, 100) || "Menyu",
    input_message_content: { message_text: share.text.slice(0, 4096) },
    ...(open ? { reply_markup: { inline_keyboard: [[{ text: "🍽 Ochish", url: open }]] } } : {}),
  };
  try {
    const r = (await callBot("savePreparedInlineMessage", {
      user_id: userId,
      result,
      allow_user_chats: true,
      allow_bot_chats: true,
      allow_group_chats: true,
      allow_channel_chats: false,
    })) as { id?: string } | null;
    if (!r?.id) throw new Error("id yo'q");
    return { id: String(r.id) };
  } catch (e) {
    console.warn("[share]", (e as Error).message);
    throw new HttpError(502, "Telegram ulashishni tayyorlay olmadi. Matnni nusxalab yuboring.");
  }
}

export async function sharePlan(actor: Actor, planId: unknown) {
  return savePrepared(actor, await planShareText(actor, planId));
}

export async function shareWeek(actor: Actor, from?: unknown, meal?: unknown) {
  return savePrepared(actor, await weekShareText(actor, from, meal));
}
