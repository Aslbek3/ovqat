// Random tanlash mantig'i testlari:  npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import type { DishDTO, IngredientDTO } from "../lib/constants";
import {
  WEIGHTS,
  choose,
  contrastFactor,
  dishWeight,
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
    ingredients: (o.ings ?? []).map((n) => ING[n]),
  };
}

const NOW = new Date("2026-12-10T08:00:00Z"); // Toshkentda 13:00, qish
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 864e5);

function ctx(o: Partial<PickContext> = {}): PickContext {
  return { now: NOW, season: "qish", lastCooked: new Map(), yesterdayCategories: new Set(), ...o };
}

function req(o: Partial<PickRequest> = {}): PickRequest {
  return { meals: [], categories: [], maxTime: null, have: [], light: false, meat: null, ignoreRecent: false, exclude: [], ...o };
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
    const fav = dish("Manti", { isFavorite: true });
    const plain = dish("Chuchvara");
    assert.equal(dishWeight(fav, ctx()) / dishWeight(plain, ctx()), WEIGHTS.favorite);
    const freq = frequencies([fav, plain], ctx());
    assert.ok(Math.abs(freq("Manti") - 2 / 3) < 0.03, `Manti ulushi ${freq("Manti")}`);
  });

  test("taqsimot og'irliklarga mos keladi (uzoq qilinmagan + sevimli)", () => {
    const a = dish("A", { isFavorite: true }); // hech qilinmagan
    const b = dish("B"); // 10 kun oldin
    const c = ctx({ lastCooked: new Map([[b.id, daysAgo(10)]]) });
    const wa = dishWeight(a, c);
    const wb = dishWeight(b, c);
    const freq = frequencies([a, b], c);
    assert.ok(Math.abs(freq("A") - wa / (wa + wb)) < 0.03);
  });

  test("🚫 yashirilgan ovqat hech qachon chiqmaydi", () => {
    const hidden = dish("Yoqmaydigan", { isHidden: true, isFavorite: true });
    const ok = dish("Oddiy");
    const freq = frequencies([hidden, ok], ctx(), 500);
    assert.equal(freq("Yoqmaydigan"), 0);
    const res = choose([hidden], req(), ctx());
    assert.equal(res.dish, null);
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
