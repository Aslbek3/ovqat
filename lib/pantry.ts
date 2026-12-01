// Uydagi mahsulotlar: bozorlik masalliqlarini ovqat teglariga ("go'sht", "guruch"...) moslash (sof funksiya)
import { normalizeName } from "./shopping";

/** Teg → bozorlikda uchrashi mumkin bo'lgan boshqa nomlar */
const ALIASES: Record<string, string[]> = {
  "go'sht": ["qiyma", "bifshteks"],
  makaron: ["spagetti", "vermishel", "lapsha"],
  kolbasa: ["sosiska"],
  "ko'kat": ["shivit", "kashnich", "rayhon"],
};

/**
 * "Mol go'shti" → go'sht, "Bulg'or qalampiri" → qalampir, "Un" → un.
 * Qisqa teglar (≤3 harf: un, sut) faqat to'liq so'z bo'lib mos keladi ("unvon" emas).
 */
export function tagsForItem(itemName: string, tags: { id: number; name: string }[]): number[] {
  const words = normalizeName(itemName).split(/[\s,/]+/).filter(Boolean);
  const hit = (cand: string) => words.some((w) => w === cand || (cand.length >= 4 && w.startsWith(cand)));
  return tags.filter((t) => hit(t.name) || (ALIASES[t.name] ?? []).some(hit)).map((t) => t.id);
}