// Webhook'dan kelgan update'larni qayta ishlash: /start va inline 👍/👎
import { timingSafeEqual } from "node:crypto";
import { prisma } from "./db";
import { callBot } from "./bot";
import { parseVoteData, voteKeyboard } from "./bot-format";
import { env, openAppLink } from "./env";
import { HttpError } from "./auth";
import { castVote } from "./services/plans";
import { handleBotCallback, handleCommand } from "./bot-commands";

/** X-Telegram-Bot-Api-Secret-Token tekshiruvi (vaqt bo'yicha xavfsiz taqqoslash) */
export function secretOk(header: string | null, secret = env.webhookSecret): boolean {
  if (!header || !secret) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

type TgUpdate = {
  message?: { text?: string; chat?: { id: number; type?: string }; from?: { id: number } };
  callback_query?: {
    id: string;
    data?: string;
    from: { id: number };
    message?: { message_id: number; chat: { id: number } };
  };
};

const answer = (id: string, text: string, alert = false) =>
  callBot("answerCallbackQuery", { callback_query_id: id, text, show_alert: alert }).then(() => undefined, () => undefined);

async function handleVote(cb: NonNullable<TgUpdate["callback_query"]>) {
  const parsed = parseVoteData(cb.data);
  if (!parsed) return answer(cb.id, "Noma'lum tugma");
  // Foydalanuvchi shu rejaning oilasida a'zo bo'lishi shart
  const plan = await prisma.plan.findUnique({ where: { id: parsed.planId }, select: { groupId: true } });
  const member = plan ? await prisma.member.findUnique({ where: { groupId_telegramId: { groupId: plan.groupId, telegramId: String(cb.from.id) } } }) : null;
  if (!plan || !member) return answer(cb.id, "Siz bu oilada emassiz yoki reja o'chirilgan", true);
  try {
    const dto = await castVote({ memberId: member.id, groupId: plan.groupId }, parsed.planId, parsed.value);
    await answer(cb.id, dto.myVote === 0 ? "Ovoz bekor qilindi" : dto.myVote === 1 ? "👍 Qabul qilindi" : "👎 Qabul qilindi");
    if (cb.message)
      await callBot("editMessageReplyMarkup", {
        chat_id: cb.message.chat.id,
        message_id: cb.message.message_id,
        reply_markup: voteKeyboard(dto.id, dto.up.length, dto.down.length, env.botUsername ? openAppLink() : null),
      }).catch((e) => {
        // Matn o'zgarmasa Telegram "message is not modified" deydi — bu xato emas
        if (!String((e as Error).message).includes("not modified")) throw e;
      });
  } catch (e) {
    await answer(cb.id, e instanceof HttpError ? e.message : "Xatolik yuz berdi", true);
  }
}

export async function handleUpdate(update: TgUpdate): Promise<void> {
  if (update.callback_query) {
    const cb = update.callback_query;
    if (cb.data?.startsWith("v:")) return handleVote(cb);
    if (await handleBotCallback(cb)) return;
    return handleVote(cb); // noma'lum tugma — "Noma'lum tugma" javobi
  }
  if (update.message?.text && update.message.chat) await handleCommand({ chat: update.message.chat, from: update.message.from, text: update.message.text });
}
