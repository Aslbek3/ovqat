// Random tanlash mantig'i testlari:  npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import type { DishDTO, IngredientDTO } from "../lib/constants";
import {
  WEIGHTS,
  choose,
  contrastFactor,
  dishWeight,
  dislikeFactor,
  favoriteFactor,
  generateWeek,
  isExcludedByDislikes,
  missingIngredients,
  recencyFactor,
  seasonFactor,
  type PickContext,
  type PickRequest,
} from "../lib/pick-core";

// ---------- Yordamchilar ----------
const ING: Record<string, IngredientDTO> = Object.fromEntries(
  ["go'sht", "tovuq", "un", "tuxum", "sut", "guruch", "sabzi", "qalampir", "kartoshka", "bodring"].map((name, i) => [
    name,
    { id: i + 1, name, emoji: "" },
  ]),
);

let nextId = 1;
function dish(name: string, o: Partial<DishDTO> & { ings?: string[] } = {}): DishDTO {
  return {
    id: nextId++,
    name,
    category: o.category ?? "quyuq",
    cookTime: o.cookTime ?? 30,
    season: o.season ?? "hamma",
    meals: o.meals ?? ["nonushta", "tushlik", "kechki"],
    isFavorite: o.isFavorite ?? false,
    isHidden: o.isHidden ?? false,
    isVerified: false,
    isOwn: false,
    hasOverride: false,
    servings: 4,
    priceLevel: (o.priceLevel ?? 2) as 1 | 2 | 3,
    ingredients: (o.ings ?? []).map((n) => ING[n]),
  };
}

const NOW = new Date("2026-12-10T08:00:00Z"); // Toshkentda 13:00, qish
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 864e5);

function ctx(o: Partial<PickContext> = {}): PickContext {
  return { now: NOW, season: "qish", lastCooked: new Map(), yesterdayCategories: new Set(), ...o };
}

function req(o: Partial<PickRequest> = {}): PickRequest {
  return { meals: [], categories: [], maxTime: null, have: [], light: false, cheap: false, meat: null, ignoreRecent: false, exclude: [], ...o };
}

/** Takrorlanadigan "random" (mulberry32) */
function rng(seed = 42) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function frequencies(dishes: DishDTO[], c: PickContext, runs = 6000, r: Partial<PickRequest> = {}) {
  const rand = rng();
  const counts = new Map<string, number>();
  for (let i = 0; i < runs; i++) {
    const res = choose(dishes, req(r), c, rand);
    assert.ok(res.dish);
    counts.set(res.dish.name, (counts.get(res.dish.name) ?? 0) + 1);
  }
  return (name: string) => (counts.get(name) ?? 0) / runs;
}

// ---------- Og'irlik ----------
describe("og'irlik", () => {
  test("qancha uzoq qilinmagan bo'lsa, shuncha og'ir; hech qilinmagan eng yuqori", () => {
    assert.ok(recencyFactor(null) > recencyFactor(30));
    assert.ok(recencyFactor(30) > recencyFactor(8));
    assert.equal(recencyFactor(null), recencyFactor(WEIGHTS.neverCookedDays));
    assert.equal(recencyFactor(500), recencyFactor(WEIGHTS.neverCookedDays), "60 kundan keyin o'smaydi");
  });

  test("mavsum bloklamaydi, faqat og'irlikni o'zgartiradi", () => {
    assert.equal(seasonFactor("hamma", "qish"), 1);
    assert.equal(seasonFactor("qish", "qish"), WEIGHTS.seasonMatch);
    assert.equal(seasonFactor("yoz", "qish"), WEIGHTS.seasonOff);
    assert.equal(seasonFactor("yoz", null), 1, "bahor/kuzda hammasi teng");

    const winter = dish("Kuza", { season: "qish" });
    const summer = dish("Okroshka", { season: "yoz" });
    const freq = frequencies([winter, summer], ctx());
    assert.ok(freq("Okroshka") > 0.05, "yozgi taom qishda ham chiqishi mumkin");
    assert.ok(freq("Kuza") > freq("Okroshka") * 3, "qishki taom ancha ko'p chiqadi");
  });

  test("kecha suyuq bo'lsa — bugun quyuqqa ustunlik, va aksincha", () => {
    const y = new Set(["suyuq"]);
    assert.equal(contrastFactor("quyuq", y), WEIGHTS.contrast);
    assert.equal(contrastFactor("suyuq", y), WEIGHTS.sameAsYesterday);
    assert.equal(contrastFactor("salat", y), 1);
    assert.equal(contrastFactor("suyuq", new Set(["quyuq"])), WEIGHTS.contrast);
    assert.equal(contrastFactor("quyuq", new Set(["suyuq", "quyuq"])), 1, "ikkalasi ham bo'lsa — ta'sir yo'q");

    const soup = dish("Mastava", { category: "suyuq" });
    const main = dish("Osh", { category: "quyuq" });
    const freq = frequencies([soup, main], ctx({ yesterdayCategories: y }));
    const expected = WEIGHTS.contrast / (WEIGHTS.contrast + WEIGHTS.sameAsYesterday);
    assert.ok(Math.abs(freq("Osh") - expected) < 0.03, `Osh ulushi ${freq("Osh")} ≈ ${expected}`);
  });

  test("sevimli ovqat ikki barobar ko'p chiqadi", () => {
    const fav = dish("Manti");
    const plain = dish("Chuchvara");
    const c = ctx({ memberCount: 1, favCounts: new Map([[fav.id, 1]]) });
    assert.equal(dishWeight(fav, c) / dishWeight(plain, c), WEIGHTS.favorite);
    const freq = frequencies([fav, plain], c);
    assert.ok(Math.abs(freq("Manti") - 2 / 3) < 0.03, `Manti ulushi ${freq("Manti")}`);
  });

  test("taqsimot og'irliklarga mos keladi (uzoq qilinmagan + sevimli)", () => {
    const a = dish("A"); // hech qilinmagan + sevimli
    const b = dish("B"); // 10 kun oldin
    const c = ctx({ lastCooked: new Map([[b.id, daysAgo(10)]]), favCounts: new Map([[a.id, 1]]) });
    const wa = dishWeight(a, c);
    const wb = dishWeight(b, c);
    const freq = frequencies([a, b], c);
    assert.ok(Math.abs(freq("A") - wa / (wa + wb)) < 0.03);
  });

  test("🚫 yagona a'zo yemasa — ovqat hech qachon chiqmaydi", () => {
    const hidden = dish("Yoqmaydigan");
    const ok = dish("Oddiy");
    const c = ctx({ memberCount: 1, dislikers: new Map([[hidden.id, ["Sardor"]]]) });
    assert.equal(frequencies([hidden, ok], c, 500)("Yoqmaydigan"), 0);
    assert.equal(choose([hidden], req(), c).dish, null);
  });

  test("7 kun ichida qilingan chiqmaydi, ignoreRecent bilan chiqadi", () => {
    const d = dish("Osh");
    const c = ctx({ lastCooked: new Map([[d.id, daysAgo(3)]]) });
    const blocked = choose([d], req(), c);
    assert.equal(blocked.dish, null);
    assert.deepEqual(blocked.suggestions, [{ key: "recent", count: 1 }]);
    assert.equal(choose([d], req({ ignoreRecent: true }), c).dish?.name, "Osh");
    assert.equal(choose([d], req(), ctx({ lastCooked: new Map([[d.id, daysAgo(8)]]) })).dish?.name, "Osh");
  });
});

// ---------- "Uyda nima bor?" ----------
describe("uyda nima bor — 1 ta yetishmasa ham bo'ladi", () => {
  const id = (n: string) => ING[n].id;

  test("missingIngredients qoidalari", () => {
    const manti = dish("Manti", { ings: ["un", "go'sht"] });
    const lagmon = dish("Lag'mon", { ings: ["un", "go'sht", "qalampir"] });
    const fried = dish("Qovurilgan kartoshka", { ings: ["kartoshka"] });
    const have = new Set([id("un")]);
    assert.deepEqual(missingIngredients(manti, have)?.map((i) => i.name), ["go'sht"]);
    assert.equal(missingIngredients(lagmon, have), null, "2 ta yetishmasa — chiqmaydi");
    assert.equal(missingIngredients(fried, have), null, "hech bir masalliq bo'lmasa — chiqmaydi");
    assert.deepEqual(missingIngredients(manti, new Set()), [], "filtr bo'sh — tekshirilmaydi");
  });

  test("hamma masalliqi bor ovqatlar birinchi navbatda, keyin 1 tasi yetishmaydiganlar", () => {
    const omlet = dish("Omlet", { ings: ["tuxum", "sut"] });
    const manti = dish("Manti", { ings: ["un", "go'sht"] });
    const lagmon = dish("Lag'mon", { ings: ["un", "go'sht", "qalampir"] });
    const have = [id("tuxum"), id("sut"), id("un")];
    const all = [omlet, manti, lagmon];
    const rand = rng(7);
    for (let i = 0; i < 200; i++) {
      const res = choose(all, req({ have }), ctx(), rand);
      assert.equal(res.dish?.name, "Omlet");
      assert.deepEqual(res.dish?.missing, []);
    }
    const next = choose(all, req({ have, exclude: [omlet.id] }), ctx());
    assert.equal(next.dish?.name, "Manti");
    assert.deepEqual(next.dish?.missing.map((i) => i.name), ["go'sht"]);
    // Lag'mon (2 ta yetishmaydi) hech qachon chiqmaydi → ikkalasi ko'rsatilgach qaytadan aylanadi
    const cycle = choose(all, req({ have, exclude: [omlet.id, manti.id] }), ctx());
    assert.equal(cycle.dish && "cycled" in cycle ? cycle.cycled : null, true);
    assert.notEqual(cycle.dish?.name, "Lag'mon");
  });
});

// ---------- Sessiyada takrorlanmaslik ----------
describe("Boshqasi — sessiyada takrorlanmaslik", () => {
  test("hammasi tugaguncha qayta chiqmaydi, keyin qaytadan boshlanadi", () => {
    const dishes = Array.from({ length: 12 }, (_, i) => dish(`Taom ${i}`, { isFavorite: i === 0 }));
    const rand = rng(3);
    const exclude: number[] = [];
    for (let i = 0; i < dishes.length; i++) {
      const res = choose(dishes, req({ exclude }), ctx(), rand);
      assert.ok(res.dish && "cycled" in res);
      assert.equal(res.cycled, false);
      assert.ok(!exclude.includes(res.dish.id), `${res.dish.name} takrorlandi`);
      assert.equal(res.poolSize, dishes.length - i);
      exclude.push(res.dish.id);
    }
    const after = choose(dishes, req({ exclude }), ctx(), rand);
    assert.ok(after.dish && "cycled" in after && after.cycled, "hammasi ko'rsatilgach — cycled");
  });
});

// ---------- Tez filtrlar va bo'sh natija ----------
describe("tez filtrlar", () => {
  const osh = dish("Osh", { category: "quyuq", cookTime: 120, ings: ["go'sht", "guruch", "sabzi"] });
  const omlet = dish("Omlet", { category: "quyuq", cookTime: 10, ings: ["tuxum", "sut"] });
  const tovuq = dish("Tovuq sho'rva", { category: "suyuq", cookTime: 60, ings: ["tovuq", "kartoshka", "sabzi"] });
  const somsa = dish("Ko'k somsa", { category: "xamirli", cookTime: 90, ings: ["un"] });
  const all = [osh, omlet, tovuq, somsa];
  const names = (r: Partial<PickRequest>) => {
    const seen = new Set<string>();
    const exclude: number[] = [];
    for (let i = 0; i < 10; i++) {
      const res = choose(all, req({ ...r, exclude }), ctx());
      if (!res.dish || ("cycled" in res && res.cycled)) break;
      seen.add(res.dish.name);
      exclude.push(res.dish.id);
    }
    return [...seen].sort();
  };

  test("⚡ Tez, 🥗 Yengil, 🥩 Go'shtli, 🌱 Go'shtsiz", () => {
    assert.deepEqual(names({ maxTime: 30 }), ["Omlet"]);
    assert.deepEqual(names({ light: true }), ["Omlet", "Tovuq sho'rva"]);
    assert.deepEqual(names({ meat: "with" }), ["Osh", "Tovuq sho'rva"]);
    assert.deepEqual(names({ meat: "without" }), ["Ko'k somsa", "Omlet"]);
  });

  test("bo'sh natijada qaysi filtrni yumshatish kerakligi aytiladi", () => {
    const res = choose(all, req({ maxTime: 30, meat: "with" }), ctx());
    assert.equal(res.dish, null);
    if (res.dish === null) {
      assert.deepEqual(res.suggestions.map((s) => s.key).sort(), ["maxTime", "meat"]);
    }
  });
});

// ---------- 4-bosqich: oila bo'yicha og'irliklar ----------
describe("oila bo'yicha og'irliklar", () => {
  const names = ["Dilnoza", "Sardor", "Aziza", "Bobur"];

  test("❤️ — a'zolarning qancha qismi sevsa, shuncha oshadi", () => {
    assert.equal(favoriteFactor(0, 4), 1);
    assert.equal(favoriteFactor(1, 1), WEIGHTS.favorite);
    assert.equal(favoriteFactor(2, 4), 1 + (WEIGHTS.favorite - 1) * 0.5);
    assert.equal(favoriteFactor(4, 4), WEIGHTS.favorite);
    assert.equal(favoriteFactor(9, 4), WEIGHTS.favorite, "100% dan oshmaydi");
  });

  test("🚫 — bitta a'zo yemasa ×0.3, yarmidan ko'pi yemasa umuman chiqmaydi", () => {
    const d = dish("Jigar");
    const one = ctx({ memberCount: 4, dislikers: new Map([[d.id, [names[1]]]]) });
    assert.equal(dislikeFactor(d.id, one), WEIGHTS.dislike);
    assert.equal(isExcludedByDislikes(d.id, one), false);
    // aniq yarmi (2/4) — hali chiqishi mumkin; yarmidan ko'pi (3/4) — chiqmaydi
    assert.equal(isExcludedByDislikes(d.id, ctx({ memberCount: 4, dislikers: new Map([[d.id, names.slice(0, 2)]]) })), false);
    const three = ctx({ memberCount: 4, dislikers: new Map([[d.id, names.slice(0, 3)]]) });
    assert.equal(isExcludedByDislikes(d.id, three), true);
    assert.equal(choose([d], req(), three).dish, null);
    assert.equal(dislikeFactor(d.id, ctx({ memberCount: 4 })), 1);
  });

  test("yemaydigan ovqat kamroq chiqadi: ulushi ×0.3 nisbatda", () => {
    const a = dish("A");
    const b = dish("B");
    const c = ctx({ memberCount: 4, dislikers: new Map([[a.id, ["Sardor"]]]) });
    const freq = frequencies([a, b], c);
    const expected = WEIGHTS.dislike / (WEIGHTS.dislike + 1);
    assert.ok(Math.abs(freq("A") - expected) < 0.03, `A ulushi ${freq("A")} ≈ ${expected}`);
  });

  test("kartada kim yemasligi va kim xohlashi ko'rsatiladi", () => {
    const d = dish("Mastava");
    const c = ctx({ memberCount: 4, dislikers: new Map([[d.id, ["Sardor"]]]), wished: new Map([[d.id, ["Dilnoza", "Aziza"]]]) });
    const res = choose([d], req(), c);
    assert.ok(res.dish);
    assert.deepEqual(res.dish.dislikedBy, ["Sardor"]);
    assert.deepEqual(res.dish.wantedBy, ["Dilnoza", "Aziza"]);
  });

  test("🙋 xohlangan ovqat ×2 og'irlik", () => {
    const a = dish("A");
    const b = dish("B");
    const c = ctx({ wished: new Map([[a.id, ["Dilnoza"]]]) });
    assert.equal(dishWeight(a, c) / dishWeight(b, c), WEIGHTS.wish);
    assert.ok(Math.abs(frequencies([a, b], c)("A") - 2 / 3) < 0.03);
  });

  test("haftalik menyu: 7 kun, hafta ichida takrorlanmaydi, kunlar almashadi", () => {
    const all = Array.from({ length: 20 }, (_, i) => dish(`Taom ${i}`, { category: i % 2 ? "suyuq" : "quyuq" }));
    const days = ["d1", "d2", "d3", "d4", "d5", "d6", "d7"];
    const week = generateWeek(all, req(), ctx(), days, rng(11));
    assert.equal(week.length, 7);
    assert.ok(week.every((w) => w.dish));
    assert.equal(new Set(week.map((w) => w.dish!.id)).size, 7, "takrorlanmadi");
    // Suyuq/quyuq tanlovga ta'sir qiladi (statistik emas — kamida bir marta almashgan bo'lishi kerak)
    const cats = week.map((w) => w.dish!.category);
    assert.ok(cats.some((c, i) => i > 0 && c !== cats[i - 1]));
  });
});
// ---------- 5-bosqich: narx darajasi ----------
describe("narx darajasi", () => {
  test("💰 Arzon filtri faqat arzon ovqatlarni qoldiradi; natija bo'lmasa yumshatish taklif qilinadi", () => {
    const cheap = dish("Omlet", { priceLevel: 1 } as Partial<DishDTO>);
    const mid = dish("Tovuq", { priceLevel: 2 } as Partial<DishDTO>);
    const dear = dish("Osh", { priceLevel: 3 } as Partial<DishDTO>);
    for (let i = 0; i < 50; i++) assert.equal(choose([cheap, mid, dear], req({ cheap: true }), ctx()).dish?.name, "Omlet");
    const none = choose([mid, dear], req({ cheap: true }), ctx());
    assert.equal(none.dish, null);
    if (none.dish === null) assert.deepEqual(none.suggestions, [{ key: "cheap", count: 2 }]);
  });
});