// Bot chat buyruqlari (ilovani ochmasdan): /ovqat, /bugun, /bozorlik, /qidir + ularning inline tugmalari
import { callBot } from "./bot";
import { prisma } from "./db";
import { dishCardKeyboard, dishCardText, mealKeyboard, openKeyboard, parseIdList, planMessage, recipeText, shoppingView, voteKeyboard, MEAL_BUTTONS, type InlineKeyboard } from "./bot-format";
import { actorForTelegramId } from "./actor";
import { HttpError } from "./auth";
import { assertCan, can, type Actor } from "./access";
import { priceOf, type MealKey, type PickedDish } from "./constants";
import { dayKey, relativeDayLabel } from "./dates";
import { env, openAppLink } from "./env";
import { notifyPlan } from "./notify";
import { buildContext, pickDishFor } from "./pick";
import { parsePickRequest } from "./pick-core";
import { listDishes } from "./services/dishes";
import { listPlans, setPlan } from "./services/plans";
import { getRecipe } from "./services/recipes";
import { getShopping, markBought } from "./services/shopping";

/** Telegram'ning "/" menyusi uchun (setMyCommands) — scripts/set-webhook.mjs bilan bir xil bo'lishi kerak */
export const BOT_COMMANDS = [
  { command: "start", description: "Ovqat tanla'ni ochish" },
  { command: "ovqat", description: "Bugun nima pishirsak? (random karta)" },
  { command: "bugun", description: "Bugungi rejalar va 👍/👎" },
  { command: "bozorlik", description: "Bozorlik ro'yxati" },
  { command: "qidir", description: "Ovqat qidirish: /qidir guruch" },
];

type Msg = { chat: { id: number; type?: string }; from?: { id: number }; text?: string };
type Cb = { id: string; data?: string; from: { id: number }; message?: { message_id: number; chat: { id: number } } };

const openUrl = () => (env.botUsername ? openAppLink() : null);
const openKb = (): InlineKeyboard | undefined => (env.appUrl ? openKeyboard(env.appUrl) : openUrl() ? { inline_keyboard: [[{ text: "🍽 Ochish", url: openUrl()! }]] } : undefined);
const send = (chat_id: number, text: string, reply_markup?: InlineKeyboard) =>
  callBot("sendMessage", { chat_id, text, ...(reply_markup ? { reply_markup } : {}) });
const edit = (cb: Cb, text: string, reply_markup?: InlineKeyboard) =>
  cb.message
    ? callBot("editMessageText", { chat_id: cb.message.chat.id, message_id: cb.message.message_id, text, ...(reply_markup ? { reply_markup } : {}) }).catch((e) => {
        if (!String((e as Error).message).includes("not modified")) throw e;
      })
    : Promise.resolve();
const answer = (cb: Cb, text?: string, alert = false) => callBot("answerCallbackQuery", { callback_query_id: cb.id, ...(text ? { text, show_alert: alert } : {}) }).then(() => undefined, () => undefined);

const norm = (s: string) => s.toLowerCase().replace(/[‘’ʻʼ`´]/g, "'").trim();
const MEAL_PHRASE: Record<MealKey, string> = { nonushta: "nonushta", tushlik: "tushlik", kechki: "kechki ovqat" };

async function cardFor(actor: Actor, dishId: number, exclude: number[]) {
  const [all, ctx] = await Promise.all([listDishes(actor), buildContext(actor.groupId)]);
  const d = all.find((x) => x.id === dishId);
  if (!d) throw new HttpError(404, "Ovqat topilmadi");
  const card: Pick<PickedDish, "name" | "cookTime" | "servings" | "priceLevel" | "dislikedBy" | "wantedBy"> = { ...d, dislikedBy: ctx.dislikers?.get(d.id) ?? [], wantedBy: ctx.wished?.get(d.id) ?? [] };
  return { text: dishCardText(card), keyboard: dishCardKeyboard(dishId, can(actor, "plan.write"), exclude) };
}

const noFamily = (chat: number) => send(chat, "Avval ilovada oila yarating yoki kod bilan qo'shiling 👇", openKb());

/** Buyruq bo'lsa qayta ishlaydi va true qaytaradi */
export async function handleCommand(msg: Msg): Promise<boolean> {
  const m = /^\/(\w+)(?:@\w+)?(?:\s+([\s\S]*))?$/.exec(msg.text?.trim() ?? "");
  if (!m || (msg.chat.type ?? "private") !== "private") return false;
  const [cmd, arg] = [m[1].toLowerCase(), (m[2] ?? "").trim()];
  const chat = msg.chat.id;

  if (cmd === "start") {
    await send(chat, "Salom! 👋 Men «Ovqat tanla» botiman — bugun nima pishirishni oilangiz bilan birga hal qilamiz.\nIlovani ochish uchun tugmani bosing.\n\nBuyruqlar: /ovqat · /bugun · /bozorlik · /qidir", openKb());
    return true;
  }
  if (!["ovqat", "bugun", "bozorlik", "qidir"].includes(cmd)) return false;

  const actor = await actorForTelegramId(String(msg.from?.id ?? chat));
  if (!actor) return noFamily(chat).then(() => true);

  if (cmd === "ovqat") {
    const r = await pickDishFor(actor, parsePickRequest({}));
    if (!r.dish) return send(chat, "Mos ovqat topilmadi 😕", openKb()).then(() => true);
    await send(chat, dishCardText(r.dish), dishCardKeyboard(r.dish.id, can(actor, "plan.write"), [r.dish.id]));
  } else if (cmd === "bugun") {
    const plans = await listPlans(actor, dayKey(new Date()), dayKey(new Date()));
    if (plans.length === 0) await send(chat, "Bugun hali reja belgilanmagan 🗓️", openKb());
    const group = plans.length ? await prisma.group.findUnique({ where: { id: actor.groupId }, select: { name: true } }) : null;
    for (const p of plans)
      await send(chat, planMessage({ date: p.date, meal: p.meal, dishName: p.dishName, cookName: p.cookName, drinkName: p.drink?.name, fruitName: p.fruit?.name, dessertName: p.dessert?.name, groupName: group?.name ?? "" }, "new") + (p.status === "tayyor" ? "\n✅ Tayyor" : ""), voteKeyboard(p.id, p.up.length, p.down.length, openUrl()));
  } else if (cmd === "bozorlik") {
    const v = shoppingView(await getShopping(actor), openUrl());
    await send(chat, v.text, v.keyboard);
  } else {
    if (!arg) return send(chat, "Qidirish uchun so'z yozing. Masalan: /qidir guruch").then(() => true);
    const q = norm(arg);
    const found = (await listDishes(actor))
      .filter((d) => norm(d.name).includes(q) || d.ingredients.some((i) => norm(i.name).includes(q)))
      .sort((a, b) => Number(norm(b.name).startsWith(q)) - Number(norm(a.name).startsWith(q)) || a.name.localeCompare(b.name, "uz"))
      .slice(0, 5);
    if (found.length === 0) return send(chat, `«${arg}» bo'yicha hech narsa topilmadi 🤷`).then(() => true);
    await send(
      chat,
      `🔍 «${arg}» — ${found.length} ta natija:\n` + found.map((d, i) => `${i + 1}. ${d.name} — ⏱ ${d.cookTime} daq · 💰 ${priceOf(d.priceLevel).label}`).join("\n"),
      { inline_keyboard: found.map((d) => [{ text: `📖 ${d.name}`, callback_data: `r:${d.id}` }]) },
    );
  }
  return true;
}

/** Buyruq tugmalari: r (retsept), n (boshqasi), p (mahal tanlash), m (rejaga), c (orqaga), b (olindi) */
export async function handleBotCallback(cb: Cb): Promise<boolean> {
  const m = /^([rnpmcb]):(.*)$/.exec(cb.data ?? "");
  if (!m) return false;
  const actor = await actorForTelegramId(String(cb.from.id));
  if (!actor) {
    await answer(cb, "Avval ilovada oila yarating yoki qo'shiling", true);
    return true;
  }
  try {
    const [kind, rest] = [m[1], m[2]];
    const parts = rest.split(":");
    if (kind === "r") {
      const rec = await getRecipe(actor, Number(parts[0]));
      const { text, truncated } = recipeText({ name: rec.dish.name, servings: rec.servings, items: rec.items, steps: rec.steps });
      const full = env.appUrl ? { text: "📲 To'liq (Mini App)", web_app: { url: `${env.appUrl}/retsept/${rec.dish.id}` } } : openUrl() ? { text: "📲 To'liq (Mini App)", url: openUrl()! } : null;
      await answer(cb);
      if (cb.message) await send(cb.message.chat.id, text, truncated && full ? { inline_keyboard: [[full]] } : undefined);
    } else if (kind === "n") {
      assertSeen(parts[0]);
      const exclude = parseIdList(parts[0]);
      const r = await pickDishFor(actor, parsePickRequest({ exclude }));
      if (!r.dish) await answer(cb, "Boshqa mos ovqat topilmadi", true);
      else {
        await answer(cb);
        await edit(cb, dishCardText(r.dish), dishCardKeyboard(r.dish.id, can(actor, "plan.write"), r.cycled ? [r.dish.id] : [...exclude, r.dish.id]));
      }
    } else if (kind === "p") {
      assertCan(actor, "plan.write");
      await answer(cb);
      const c = await cardFor(actor, Number(parts[0]), []);
      await edit(cb, `${c.text}\n\nQaysi mahalga qo'shamiz?`, mealKeyboard(Number(parts[0])));
    } else if (kind === "c") {
      await answer(cb);
      const c = await cardFor(actor, Number(parts[0]), [Number(parts[0])]);
      await edit(cb, c.text, c.keyboard);
    } else if (kind === "m") {
      const meal = parts[1] as MealKey;
      if (!MEAL_BUTTONS.some((b) => b.key === meal)) throw new HttpError(400, "Mahal noto'g'ri");
      const r = await setPlan(actor, { date: dayKey(new Date()), meal, dishId: Number(parts[0]) });
      await answer(cb, "Rejaga qo'shildi ✅");
      await edit(cb, `✅ Rejaga qo'shildi\n🍽 ${relativeDayLabel(r.plan.date)} ${MEAL_PHRASE[meal]}: ${r.plan.dishName}`, openKb());
      await notifyPlan(r.plan.id, r.kind, actor.memberId).catch((e) => console.warn("[notify]", (e as Error).message));
    } else {
      const ids = parseIdList(parts[0]);
      await markBought(actor, ids, true);
      await answer(cb, "Olindi ✅");
      const v = shoppingView(await getShopping(actor), openUrl());
      await edit(cb, v.text, v.keyboard);
    }
  } catch (e) {
    await answer(cb, e instanceof HttpError ? e.message : "Xatolik yuz berdi", true);
  }
  return true;
}

function assertSeen(s: string) {
  if (!/^[\d.]+$/.test(s)) throw new HttpError(400, "Noto'g'ri tugma");
}