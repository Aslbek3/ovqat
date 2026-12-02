// Dasturxon qo'shimchalari: ichimlik / meva / desert (Dish qatori, category = ichimlik|meva|desert).
// Katalog (groupId = null) + oilaning o'zi qo'shgani. ❤️/🚫 va "xohlayman" asosiy taomlardagi mexanizm bilan bir xil.
import type { Dish } from "@prisma/client";
import { prisma } from "../db";
import { HttpError } from "../auth";
import { assertCan, type Actor } from "../access";
import { EXTRA_KEYS, SEASONS, isExtraCategory, type ExtraKind, type PriceLevel, type SeasonKey } from "../constants";
import { parseRecipeInput } from "../recipe";
import type { ExtraDTO } from "../types";
import { setPref, visibleDish } from "./dishes";

type View = { isFavorite?: boolean; isHidden?: boolean; wantedBy?: string[]; wishedByMe?: boolean };

function toExtraDTO(d: Dish, groupId: number, v: View = {}): ExtraDTO {
  return {
    id: d.id,
    name: d.name,
    kind: d.category as ExtraKind,
    emoji: d.emoji,
    season: (SEASONS.some((s) => s.key === d.season) ? d.season : "hamma") as SeasonKey,
    priceLevel: (d.priceLevel === 1 || d.priceLevel === 3 ? d.priceLevel : 2) as PriceLevel,
    isOwn: d.groupId !== null && d.groupId === groupId,
    isFavorite: v.isFavorite ?? false,
    isHidden: v.isHidden ?? false,
    wantedBy: v.wantedBy ?? [],
    wishedByMe: v.wishedByMe ?? false,
  };
}

async function viewFor(actor: Actor, dishIds: number[]) {
  const [prefs, wishes] = await Promise.all([
    prisma.memberDishPref.findMany({ where: { memberId: actor.memberId, dishId: { in: dishIds } } }),
    prisma.wish.findMany({
      where: { groupId: actor.groupId, doneAt: null, dishId: { in: dishIds } },
      include: { member: { select: { name: true } } },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const pref = new Map(prefs.map((p) => [p.dishId, p]));
  const wanted = new Map<number, string[]>();
  const mine = new Set<number>();
  for (const w of wishes) {
    wanted.set(w.dishId, [...(wanted.get(w.dishId) ?? []), w.member.name]);
    if (w.memberId === actor.memberId) mine.add(w.dishId);
  }
  return (d: Dish): ExtraDTO =>
    toExtraDTO(d, actor.groupId, {
      isFavorite: pref.get(d.id)?.isFavorite,
      isHidden: pref.get(d.id)?.isHidden,
      wantedBy: wanted.get(d.id),
      wishedByMe: mine.has(d.id),
    });
}

/** Ro'yxat: katalog + oila o'zi (yashirilganlari ham flag bilan). kind berilmasa — uchala tur */
export async function listExtras(actor: Actor, kind?: unknown): Promise<ExtraDTO[]> {
  if (kind !== undefined && kind !== null && kind !== "" && !isExtraCategory(String(kind))) throw new HttpError(400, "Tur noto'g'ri");
  const cats = kind ? [String(kind)] : EXTRA_KEYS;
  const rows = await prisma.dish.findMany({
    where: { category: { in: cats }, OR: [{ groupId: null }, { groupId: actor.groupId }] },
    orderBy: { name: "asc" },
  });
  const view = await viewFor(actor, rows.map((r) => r.id));
  return rows.map(view);
}

export async function getExtra(actor: Actor, id: number): Promise<ExtraDTO> {
  const d = await visibleDish(actor, id);
  if (!isExtraCategory(d.category)) throw new HttpError(404, "Qo'shimcha topilmadi");
  return (await viewFor(actor, [id]))(d);
}

/** Oilaning o'z qo'shimchasi (oshpaz). Nom katalog + oila ichida noyob. */
export async function createExtra(actor: Actor, body: unknown): Promise<ExtraDTO> {
  assertCan(actor, "dish.write");
  if (!body || typeof body !== "object") throw new HttpError(400, "Noto'g'ri so'rov");
  const b = body as Record<string, unknown>;
  const kind = String(b.kind ?? "");
  if (!isExtraCategory(kind)) throw new HttpError(400, "Turini tanlang");
  const name = typeof b.name === "string" ? b.name.trim().replace(/\s+/g, " ") : "";
  if (name.length < 2 || name.length > 60) throw new HttpError(400, "Nomi 2–60 belgi bo'lsin");
  const season = String(b.season ?? "hamma");
  if (!SEASONS.some((s) => s.key === season)) throw new HttpError(400, "Mavsum noto'g'ri");
  const priceLevel = b.priceLevel === undefined || b.priceLevel === null ? 2 : Number(b.priceLevel);
  if (priceLevel !== 1 && priceLevel !== 2 && priceLevel !== 3) throw new HttpError(400, "Narx darajasi 1–3 bo'lsin");
  const emoji = typeof b.emoji === "string" ? b.emoji.trim() : "";
  if (emoji.length > 16) throw new HttpError(400, "Emoji juda uzun");
  const parsed = parseRecipeInput({ servings: 4, items: Array.isArray(b.ingredients) ? b.ingredients : [] });
  if (!parsed.ok) throw new HttpError(400, parsed.error);

  const clash = await prisma.dish.findFirst({ where: { name, OR: [{ groupId: null }, { groupId: actor.groupId }] } });
  if (clash) throw new HttpError(409, "Bu nomli ovqat allaqachon bor");

  const dish = await prisma.dish.create({
    data: {
      name,
      groupId: actor.groupId,
      category: kind,
      cookTime: 5,
      season,
      priceLevel,
      emoji,
      forBreakfast: true,
      forLunch: true,
      forDinner: true,
      servings: 4,
      recipeItems: {
        create: parsed.data.items.map((it, position) => ({ groupId: actor.groupId, position, name: it.name, amount: it.amount, unit: it.unit })),
      },
    },
  });
  return toExtraDTO(dish, actor.groupId);
}

/** Faqat oilaning O'Z qo'shimchasini o'chirish mumkin (oshpaz); katalogniki — 403 */
export async function deleteExtra(actor: Actor, id: number) {
  assertCan(actor, "dish.write");
  const own = await prisma.dish.findFirst({ where: { id, groupId: actor.groupId, category: { in: EXTRA_KEYS } } });
  if (!own) {
    const catalog = await prisma.dish.findFirst({ where: { id, groupId: null, category: { in: EXTRA_KEYS } } });
    if (catalog) throw new HttpError(403, "Umumiy katalogdagi qo'shimchani o'chirib bo'lmaydi");
    throw new HttpError(404, "Qo'shimcha topilmadi");
  }
  await prisma.dish.delete({ where: { id } });
}

/** ❤️ / 🚫 — mening belgim (asosiy taomlardagi setPref bilan bir xil) */
export async function setExtraPref(actor: Actor, id: number, flags: { isFavorite?: boolean; isHidden?: boolean }): Promise<ExtraDTO> {
  await getExtra(actor, id); // qo'shimcha ekanini tekshiradi
  await setPref(actor, id, flags);
  return getExtra(actor, id);
}
