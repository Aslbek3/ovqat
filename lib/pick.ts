// Random tanlash mantiqi (faqat serverda)
import { prisma } from "./db";
import { NO_REPEAT_DAYS, currentSeason, seasonAllows, type DishDTO } from "./constants";
import { getAllDishes } from "./dishes";

export type PickRequest = {
  meals: string[]; // bo'sh = hammasi
  categories: string[]; // bo'sh = hammasi
  maxTime: number | null;
  have: number[]; // "Uyda nima bor?" — masalliq id'lari; bo'sh = tekshirilmaydi
  ignoreRecent: boolean; // takrorlanmaslik qoidasini vaqtincha o'chirish
  exclude: number[]; // "Boshqasi" bosilganda shu sessiyada ko'rsatilganlar
};

/** Yumshatish mumkin bo'lgan filtrlar */
export type RelaxKey = "meals" | "categories" | "maxTime" | "have" | "recent";

export type PickResponse =
  | { dish: DishDTO; poolSize: number; recentBlocked: number }
  | { dish: null; suggestions: { key: RelaxKey; count: number }[] };

export function parsePickRequest(body: unknown): PickRequest {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const strs = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);
  const nums = (v: unknown) => (Array.isArray(v) ? v.map(Number).filter(Number.isFinite) : []);
  const mt = Number(b.maxTime);
  return {
    meals: strs(b.meals),
    categories: strs(b.categories),
    maxTime: Number.isFinite(mt) && mt > 0 ? mt : null,
    have: nums(b.have),
    ignoreRecent: b.ignoreRecent === true,
    exclude: nums(b.exclude),
  };
}

export async function recentDishIds(): Promise<Set<number>> {
  const since = new Date(Date.now() - NO_REPEAT_DAYS * 24 * 60 * 60 * 1000);
  const rows = await prisma.history.findMany({
    where: { cookedAt: { gte: since }, dishId: { not: null } },
    select: { dishId: true },
  });
  return new Set(rows.map((r) => r.dishId!));
}

export async function pickDish(req: PickRequest): Promise<PickResponse> {
  const [all, recent] = await Promise.all([getAllDishes(), recentDishIds()]);
  const season = currentSeason();
  const have = new Set(req.have);

  const checks: Record<RelaxKey, (d: DishDTO) => boolean> = {
    meals: (d) => req.meals.length === 0 || d.meals.some((m) => req.meals.includes(m)),
    categories: (d) => req.categories.length === 0 || req.categories.includes(d.category),
    maxTime: (d) => req.maxTime === null || d.cookTime <= req.maxTime,
    // Ovqatning BARCHA masalliqlari uyda bo'lishi kerak
    have: (d) => have.size === 0 || d.ingredients.every((i) => have.has(i.id)),
    recent: (d) => req.ignoreRecent || !recent.has(d.id),
  };
  const keys = Object.keys(checks) as RelaxKey[];

  const base = all.filter((d) => seasonAllows(d.season, season));
  const passes = (d: DishDTO, skip?: RelaxKey) => keys.every((k) => k === skip || checks[k](d));

  let pool = base.filter((d) => passes(d));
  const recentBlocked = base.filter((d) => passes(d, "recent") && !checks.recent(d)).length;

  if (pool.length > 0) {
    // "Boshqasi" — avval ko'rsatilganlarni chiqarib tashlaymiz; hammasi ko'rib bo'lingan bo'lsa, qaytadan
    const fresh = pool.filter((d) => !req.exclude.includes(d.id));
    if (fresh.length > 0) pool = fresh;
    const dish = pool[Math.floor(Math.random() * pool.length)];
    return { dish, poolSize: pool.length, recentBlocked };
  }

  // Hech narsa qolmadi — qaysi filtrni yumshatsa nechta ovqat chiqishini hisoblaymiz
  const active: RelaxKey[] = [];
  if (req.meals.length) active.push("meals");
  if (req.categories.length) active.push("categories");
  if (req.maxTime !== null) active.push("maxTime");
  if (have.size) active.push("have");
  if (!req.ignoreRecent) active.push("recent");

  const suggestions = active
    .map((key) => ({ key, count: base.filter((d) => passes(d, key)).length }))
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count);

  return { dish: null, suggestions };
}
