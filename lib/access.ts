// Ruxsatlar — SERVERDA tekshiriladi (servislar ichida). UI'da yashirish faqat qulaylik uchun.
import { HttpError } from "./auth";

export type Role = "oshpaz" | "azo";

/** Servislarga uzatiladigan oddiy obyekt (HTTP'ga bog'liq emas — testlarda osongina yasaladi) */
export type Actor = {
  memberId: number;
  groupId: number;
  telegramId: string;
  name: string;
  role: Role;
  isOwner: boolean;
  /** SUPERADMIN_TELEGRAM_ID bilan mos kelishi */
  isSuper: boolean;
};

export type Action =
  | "plan.write" // rejani belgilash/o'zgartirish/o'chirish
  | "ready" // "Ovqat tayyor"
  | "dish.write" // oila taomlarini tahrirlash
  | "recipe.write" // retseptni tahrirlash / override / asliga qaytarish
  | "verify" // "Tekshirildi"
  | "shopping.manage" // qo'lda qo'shish, tozalash, o'chirish
  | "history.delete"
  | "menu.write" // haftalik menyu
  | "members.manage" // rol berish, chiqarish, kod, nom (owner)
  | "catalog.write" // asosiy katalog (SUPERADMIN)
  | "pantry.write" // uydagi mahsulotlar ro'yxati
  | "pick"; // tanlash ekrani (random)

const COOK_ACTIONS: Action[] = ["plan.write", "ready", "dish.write", "recipe.write", "verify", "shopping.manage", "history.delete", "menu.write", "pantry.write", "pick"];

export function can(actor: Pick<Actor, "role" | "isOwner" | "isSuper">, action: Action): boolean {
  if (action === "catalog.write") return actor.isSuper;
  if (action === "members.manage") return actor.isOwner;
  if (COOK_ACTIONS.includes(action)) return actor.role === "oshpaz";
  return false;
}

export function assertCan(actor: Pick<Actor, "role" | "isOwner" | "isSuper">, action: Action): void {
  if (!can(actor, action)) {
    const msg =
      action === "members.manage"
        ? "Bu amalni faqat oila egasi bajara oladi"
        : action === "catalog.write"
          ? "Asosiy katalogni faqat superadmin tahrirlaydi"
          : "Bu amal faqat oshpazlar uchun";
    throw new HttpError(403, msg);
  }
}
