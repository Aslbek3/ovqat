import type { SeedRecipe } from "./common";
import { QUYUQ } from "./quyuq";
import { SALAT } from "./salat";
import { SUYUQ } from "./suyuq";
import { XAMIRLI } from "./xamirli";

export type { SeedRecipe };

/** Taom nomi → retsept (seed-data.ts dagi nomlar bilan bir xil bo'lishi shart) */
export const RECIPES: Record<string, SeedRecipe> = { ...SUYUQ, ...QUYUQ, ...XAMIRLI, ...SALAT };

export type ParsedRecipe = {
  servings: number;
  items: { name: string; amount: number | null; unit: string }[];
  steps: { text: string; minutes: number | null }[];
};

export function parseSeedRecipe(r: SeedRecipe): ParsedRecipe {
  return {
    servings: r.s ?? 4,
    items: r.i.map((line) => {
      const [name, amount, unit] = line.split("|");
      if (!name || unit === undefined) throw new Error(`Noto'g'ri masalliq qatori: "${line}"`);
      return { name: name.trim(), amount: amount === "" ? null : Number(amount), unit: unit.trim() };
    }),
    steps: r.q.map((line) => {
      const m = /^(\d+)\|([\s\S]*)$/.exec(line);
      return m ? { text: m[2].trim(), minutes: Number(m[1]) } : { text: line.trim(), minutes: null };
    }),
  };
}
