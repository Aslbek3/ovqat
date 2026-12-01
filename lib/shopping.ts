// Bozorlik ro'yxati: masalliqlarni reja bo'yicha qo'shish va bir xillarini birlashtirish (sof funksiyalar)
import { NO_AMOUNT_UNIT, scaleAmount } from "./recipe";
import type { ShopItemDTO } from "./types";

export type ShopRow = {
  id: number;
  name: string;
  amount: number | null;
  unit: string;
  bought: boolean;
  boughtByName?: string | null;
};

/** "Guruch (devzira yoki lazer)" va "guruch" bir xil masalliq */
export function normalizeName(name: string) {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[‘’ʻʼ`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

const WATER = new Set(["suv", "qaynoq suv", "sovuq suv", "iliq suv", "muzdek suv"]);
/** Suv bozorlikka kirmaydi */
export const isWater = (name: string) => WATER.has(normalizeName(name));

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Bir xil nom + bir xil birlik + bir xil holat (olingan/olinmagan) qatorlari bitta bo'ladi, miqdorlar qo'shiladi.
 * Olingan va olinmagan alohida turadi: "Piyoz olindi", keyin yangi rejadan yana piyoz kerak bo'lsa — yangi qator.
 */
export function mergeShopping(rows: ShopRow[]): ShopItemDTO[] {
  const map = new Map<string, ShopItemDTO>();
  for (const r of rows) {
    const key = `${normalizeName(r.name)}|${r.unit}|${r.bought ? "1" : "0"}`;
    const cur = map.get(key);
    if (!cur) {
      map.set(key, {
        key,
        name: r.name.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim() || r.name,
        amount: r.amount,
        unit: r.unit,
        bought: r.bought,
        boughtByName: r.bought ? (r.boughtByName ?? null) : null,
        ids: [r.id],
      });
    } else {
      cur.ids.push(r.id);
      if (r.amount !== null) cur.amount = round2((cur.amount ?? 0) + r.amount);
    }
  }
  return [...map.values()].sort((a, b) => Number(a.bought) - Number(b.bought) || a.name.localeCompare(b.name, "uz"));
}

/** Retsept masalliqlaridan bozorlik qatorlari: `servings` kishilik asosdan `people` kishiga qayta hisoblanadi */
export function planShoppingRows(
  items: { name: string; amount: number | null; unit: string }[],
  servings: number,
  people: number,
): { name: string; amount: number | null; unit: string }[] {
  return items
    .filter((it) => !isWater(it.name))
    .map((it) => ({
      name: it.name,
      unit: it.unit,
      amount: it.unit === NO_AMOUNT_UNIT ? null : scaleAmount(it.amount, it.unit, servings, people),
    }));
}
