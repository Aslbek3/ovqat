// Qo'shimchalar moslik qoidalari va taklif servisi:  npx tsx --test tests/extras-rules.test.ts
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { suggestExtra, suggestExtras, isFattyMain, isHeavyMain, type ExtraCandidate, type MainDishInfo } from "../lib/extras-rules";
import type { ExtraKind } from "../lib/constants";
import { dayKey, addDays } from "../lib/dates";
import { createTestDb, toActor } from "./helpers/db";

/** Deterministik rand (mulberry32) */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let nextId = 1;
const mk = (kind: ExtraKind, name: string, season = "hamma", priceLevel = 2): ExtraCandidate => ({ id: nextId++, kind, name, season, priceLevel });

const DRINKS = ["Ko'k choy", "Qora choy", "Limonli choy", "Ayron", "Kompot", "Qahva", "Kakao", "Limonad"].map((n) => mk("ichimlik", n));
const FRUITS = ["Tarvuz", "Mandarin", "Uzum", "Banan", "O'rik"].map((n) => mk("meva", n));
const DESSERTS = ["Tort", "Muzqaymoq", "Halvo", "Mevali salat"].map((n) => mk("desert", n));
const ALL = [...DRINKS, ...FRUITS, ...DESSERTS];
const byName = (list: ExtraCandidate[], n: string) => list.find((c) => c.name === n)!;

const OSH: MainDishInfo = { name: "Osh", category: "quyuq", ingredients: ["go'sht", "guruch", "yog'"], priceLevel: 3 };
const SHORVA: MainDishInfo = { name: "Mastava", category: "suyuq", ingredients: ["go'sht", "guruch"], priceLevel: 2 };
const SALAT: MainDishInfo = { name: "Achichuk", category: "salat", ingredients: ["pomidor"], priceLevel: 1 };

const WINTER = new Date("2027-01-15T12:00:00+05:00");
const SUMMER = new Date("2026-07-15T12:00:00+05:00");
const AUTUMN = new Date("2026-10-15T12:00:00+05:00");
const SPRING = new Date("2026-04-15T12:00:00+05:00");

/** Ko'p marta tanlab, har bir nomzod necha marta chiqqanini sanaydi */
function tally(kind: ExtraKind, input: Parameters<typeof suggestExtra>[1], n = 4000, seed = 7) {
  const rand = seeded(seed);
  const counts = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const p = suggestExtra(kind, input, rand);
    if (p) counts.set(p.name, (counts.get(p.name) ?? 0) + 1);
  }
  return (name: string) => (counts.get(name) ?? 0) / n;
}
const base = { meal: "kechki", candidates: ALL, date: SPRING };

describe("tasniflash", () => {
  test("yog'li og'ir taomlar", () => {
    assert.equal(isFattyMain(OSH), true);
    assert.equal(isFattyMain({ name: "Qovurma lag'mon", category: "suyuq", ingredients: [] }), true);
    assert.equal(isFattyMain({ name: "Manti", category: "xamirli", ingredients: [] }), true);
    assert.equal(isFattyMain({ name: "Dimlama", category: "quyuq", ingredients: [] }), true);
    assert.equal(isFattyMain(SHORVA), false);
    assert.equal(isFattyMain(SALAT), false);
    assert.equal(isHeavyMain({ name: "Biftek", category: "quyuq", ingredients: [], priceLevel: 3 }), true);
    assert.equal(isHeavyMain({ name: "Biftek", category: "quyuq", ingredients: [], priceLevel: 2 }), false);
  });
});

describe("deterministik tanlov", () => {
  test("rand=0 birinchi nomzodni, rand~1 oxirgisini beradi; faqat so'ralgan tur", () => {
    const first = suggestExtra("meva", { ...base, main: SALAT, candidates: FRUITS.slice(3, 4) }, () => 0);
    assert.equal(first?.name, "Banan");
    const last = suggestExtra("ichimlik", { ...base, main: SALAT, candidates: DRINKS }, () => 0.9999999);
    assert.ok(last);
    assert.equal(last!.kind, "ichimlik");
  });

  test("nomzod yo'q bo'lsa null; kinds bo'yicha faqat so'ralgani to'ladi", () => {
    assert.equal(suggestExtra("meva", { ...base, main: OSH, candidates: DRINKS }), null);
    const r = suggestExtras({ ...base, main: OSH, kinds: ["ichimlik"] }, seeded(1));
    assert.ok(r.ichimlik);
    assert.equal(r.meva, null);
    assert.equal(r.desert, null);
    const all = suggestExtras({ ...base, main: OSH }, seeded(2));
    assert.equal(all.ichimlik?.kind, "ichimlik");
    assert.equal(all.meva?.kind, "meva");
    assert.equal(all.desert?.kind, "desert");
  });

  test("kinds aralashmaydi: ichimlik so'ralsa meva/desert hech qachon chiqmaydi", () => {
    const rand = seeded(3);
    for (let i = 0; i < 300; i++) assert.equal(suggestExtra("ichimlik", { ...base, main: OSH }, rand)!.kind, "ichimlik");
  });
});

describe("ichimlik qoidalari (statistik)", () => {
  test("osh -> ko'k choy eng ko'p", () => {
    const p = tally("ichimlik", { ...base, main: OSH, date: AUTUMN });
    const kok = p("Ko'k choy");
    for (const n of ["Qora choy", "Limonli choy", "Ayron", "Kompot", "Qahva", "Kakao", "Limonad"]) assert.ok(kok > p(n), `ko'k choy > ${n}`);
    assert.ok(kok > 0.4, `ko'k choy ulushi ${kok}`);
    assert.ok(p("Qora choy") > p("Qahva") && p("Qora choy") > p("Kakao"), "qora choy shirin/sutli ichimliklardan yuqori");
  });

  test("sho'rva -> qora choy eng ko'p", () => {
    const p = tally("ichimlik", { ...base, main: SHORVA, date: AUTUMN });
    for (const n of ["Ko'k choy", "Limonli choy", "Ayron", "Kompot", "Qahva", "Kakao", "Limonad"]) assert.ok(p("Qora choy") > p(n), `qora choy > ${n}`);
  });

  test("qish: issiq ichimlik ko'proq, yoz: sovuq ko'proq", () => {
    const hot = ["Ko'k choy", "Qora choy", "Qahva", "Kakao"];
    const cold = ["Ayron", "Kompot", "Limonad"];
    const sum = (p: (n: string) => number, names: string[]) => names.reduce((a, n) => a + p(n), 0);
    const w = tally("ichimlik", { ...base, main: SALAT, date: WINTER });
    const s = tally("ichimlik", { ...base, main: SALAT, date: SUMMER });
    assert.ok(sum(w, hot) > sum(s, hot) + 0.15, "qishda issiq ko'p");
    assert.ok(sum(s, cold) > sum(w, cold) + 0.15, "yozda sovuq ko'p");
    assert.ok(s("Qahva") < w("Qahva") && s("Kakao") < w("Kakao"), "yozda qahva/kakao kamayadi");
  });

  test("nonushta: sovuq ichimlik kamayadi, choy/sut/qahva ko'tariladi", () => {
    const b = tally("ichimlik", { ...base, main: SALAT, meal: "nonushta" });
    const k = tally("ichimlik", { ...base, main: SALAT, meal: "kechki" });
    assert.ok(b("Limonad") < k("Limonad"));
    assert.ok(b("Qahva") > k("Qahva"));
  });
});

describe("meva qoidalari (statistik)", () => {
  test("mavsumdagi meva ko'proq, mavsumdan tashqari — kam", () => {
    const summer = tally("meva", { ...base, main: SALAT, date: SUMMER });
    assert.ok(summer("Tarvuz") > summer("Mandarin") * 5, "iyulda tarvuz >> mandarin");
    assert.ok(summer("O'rik") > summer("Uzum"));
    const winter = tally("meva", { ...base, main: SALAT, date: WINTER });
    assert.ok(winter("Mandarin") > winter("Tarvuz") * 5, "yanvarda mandarin >> tarvuz");
    const autumn = tally("meva", { ...base, main: SALAT, date: AUTUMN });
    assert.ok(autumn("Uzum") > autumn("O'rik") * 5);
  });
});

describe("desert qoidalari (statistik)", () => {
  test("og'ir taom (osh) -> yengil desert; tort kam", () => {
    const p = tally("desert", { ...base, main: OSH, date: AUTUMN });
    assert.ok(p("Mevali salat") > p("Tort") * 3);
    assert.ok(p("Muzqaymoq") > p("Tort") * 3);
    assert.ok(p("Mevali salat") > p("Halvo"));
  });

  test("yengil taom -> hamma desert bemalol (tort kamaymaydi)", () => {
    const heavy = tally("desert", { ...base, main: OSH, date: AUTUMN })("Tort");
    const light = tally("desert", { ...base, main: SALAT, date: AUTUMN })("Tort");
    assert.ok(light > heavy * 2);
  });

  test("nonushta: tort deyarli chiqmaydi", () => {
    const p = tally("desert", { ...base, main: SALAT, meal: "nonushta", date: AUTUMN });
    assert.ok(p("Tort") < 0.05, `tort ${p("Tort")}`);
  });
});

describe("umumiy: so'nggi kunlar, 🚫, ❤️, xohlayman, exclude", () => {
  const input = { ...base, main: SALAT, date: AUTUMN };
  const kok = byName(DRINKS, "Ko'k choy");

  test("oxirgi 3 kunda ishlatilgani kamroq chiqadi; 4+ kun oldin hisobga olinmaydi", () => {
    const plain = tally("ichimlik", input)("Ko'k choy");
    const recent = tally("ichimlik", { ...input, recentDaysAgo: new Map([[kok.id, 1]]) })("Ko'k choy");
    const old = tally("ichimlik", { ...input, recentDaysAgo: new Map([[kok.id, 5]]) })("Ko'k choy");
    assert.ok(recent < plain / 3, `${recent} vs ${plain}`);
    assert.ok(Math.abs(old - plain) < 0.001);
  });

  test("🚫 hech qachon chiqmaydi (hatto yagona nomzod bo'lsa ham null)", () => {
    const rand = seeded(11);
    for (let i = 0; i < 500; i++) assert.notEqual(suggestExtra("ichimlik", { ...input, hiddenIds: [kok.id] }, rand)!.id, kok.id);
    assert.equal(suggestExtra("ichimlik", { ...input, candidates: [kok], hiddenIds: [kok.id] }), null);
  });

  test("❤️ va xohlayman ko'taradi (xohlayman kuchliroq)", () => {
    const plain = tally("ichimlik", input)("Kompot");
    const fav = tally("ichimlik", { ...input, favoriteIds: [byName(DRINKS, "Kompot").id] })("Kompot");
    const wanted = tally("ichimlik", { ...input, wantedIds: [byName(DRINKS, "Kompot").id] })("Kompot");
    assert.ok(fav > plain * 1.5);
    assert.ok(wanted > fav);
  });

  test("exclude (🔄): ko'rsatilganlar chiqmaydi; hammasi tugasa aylanadi, lekin 🚫 hamisha", () => {
    const rand = seeded(5);
    const ids = DRINKS.map((d) => d.id);
    for (let i = 0; i < 200; i++) {
      const p = suggestExtra("ichimlik", { ...input, exclude: ids.slice(0, 7) }, rand)!;
      assert.equal(p.id, ids[7]);
    }
    const cyc = suggestExtra("ichimlik", { ...input, exclude: ids, hiddenIds: [ids[0]] }, rand);
    assert.ok(cyc && cyc.id !== ids[0]);
  });

  test("hamma nomzod juda past og'irlikda bo'lsa ham nimadir qaytadi", () => {
    const m = new Map(DRINKS.map((d) => [d.id, 0]));
    assert.ok(suggestExtra("ichimlik", { ...input, main: OSH, recentDaysAgo: m }, seeded(9)));
  });
});

// ---------------------------------------------------------------- DB bilan servis
describe("taklif servisi (baza)", () => {
  type Prisma = typeof import("../lib/db").prisma;
  let prisma: Prisma;
  let db: ReturnType<typeof createTestDb>;
  let svc: typeof import("../lib/services/extras-suggest");
  let a: ReturnType<typeof toActor>, b: ReturnType<typeof toActor>, other: ReturnType<typeof toActor>;
  let osh: { id: number };
  let ids: Record<string, number>;
  const today = dayKey(new Date());

  before(async () => {
    db = createTestDb();
    prisma = (await import("../lib/db")).prisma;
    const groups = await import("../lib/services/groups");
    svc = await import("../lib/services/extras-suggest");
    const g = await groups.createGroup({ id: "1", name: "Dilnoza" }, "Karimovlar");
    const s = await groups.joinByCode({ id: "2", name: "Sardor" }, g.group.code);
    const go = await groups.createGroup({ id: "9", name: "Bobur" }, "Boshqa");
    a = toActor(g.member);
    b = toActor(s.member);
    other = toActor(go.member);
    osh = await prisma.dish.create({ data: { name: "Osh", category: "quyuq", cookTime: 90, forDinner: true, priceLevel: 3 } });
    ids = {};
    const mkx = async (name: string, category: string, groupId: number | null = null) => {
      ids[name] = (await prisma.dish.create({ data: { name, category, cookTime: 0, groupId, emoji: "🍵" } })).id;
    };
    await mkx("Ko'k choy", "ichimlik");
    await mkx("Qora choy", "ichimlik");
    await mkx("Ayron", "ichimlik");
    await mkx("Uzum", "meva");
    await mkx("Tort", "desert");
    await mkx("Boshqaning ichimligi", "ichimlik", go.group.id);
    await mkx("Bizning ichimlik", "ichimlik", g.group.id);
  });
  after(async () => {
    await prisma.$disconnect();
    db.cleanup();
  });

  test("kinds, DTO maydonlari va boshqa oilaning qo'shimchasi chiqmasligi", async () => {
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const r = await svc.suggestExtrasFor(a, { dishId: osh.id, meal: "kechki", kinds: ["ichimlik"] });
      assert.equal(r.meva, null);
      assert.equal(r.desert, null);
      assert.equal(r.ichimlik!.kind, "ichimlik");
      seen.add(r.ichimlik!.name);
    }
    assert.ok(!seen.has("Boshqaning ichimligi"));
    assert.ok(seen.has("Ko'k choy"));
    const own = await svc.suggestExtrasFor(a, { dishId: osh.id, meal: "kechki", kinds: ["ichimlik"], exclude: { ichimlik: [ids["Ko'k choy"], ids["Qora choy"], ids["Ayron"]] } });
    assert.equal(own.ichimlik!.name, "Bizning ichimlik");
    assert.equal(own.ichimlik!.isOwn, true);
    const all = await svc.suggestExtrasFor(a, { dishId: osh.id, meal: "kechki" });
    assert.equal(all.meva!.name, "Uzum");
    assert.equal(all.desert!.name, "Tort");
  });

  test("🚫 (har qanday a'zo), so'nggi 3 kun va xohlayman", async () => {
    // Sardor 🚫 bosdi -> Dilnoza uchun ham chiqmaydi
    await prisma.memberDishPref.create({ data: { memberId: b.memberId, dishId: ids["Ayron"], isHidden: true } });
    await prisma.memberDishPref.create({ data: { memberId: a.memberId, dishId: ids["Qora choy"], isFavorite: true } });
    for (let i = 0; i < 80; i++) {
      const r = await svc.suggestExtrasFor(a, { dishId: osh.id, meal: "kechki", kinds: ["ichimlik"] });
      assert.notEqual(r.ichimlik!.name, "Ayron");
    }
    // kecha ko'k choy ichilgan
    await prisma.plan.create({ data: { groupId: a.groupId, date: addDays(today, -1), meal: "kechki", dishId: osh.id, dishName: "Osh", drinkId: ids["Ko'k choy"] } });
    await prisma.wish.create({ data: { groupId: a.groupId, dishId: ids["Qora choy"], memberId: b.memberId } });
    let kok = 0;
    for (let i = 0; i < 120; i++) {
      const r = await svc.suggestExtrasFor(a, { dishId: osh.id, meal: "kechki", kinds: ["ichimlik"] });
      if (r.ichimlik!.name === "Ko'k choy") kok++;
      if (r.ichimlik!.name === "Qora choy") {
        assert.deepEqual(r.ichimlik!.wantedBy, ["Sardor"]);
        assert.equal(r.ichimlik!.wishedByMe, false);
        assert.equal(r.ichimlik!.isFavorite, true);
      }
    }
    assert.ok(kok < 60, `kecha ichilgan ko'k choy kam chiqishi kerak (${kok}/120)`);
  });

  test("boshqa oila taomi — 404; a'zo ham chaqira oladi", async () => {
    await assert.rejects(svc.suggestExtrasFor(other, { dishId: ids["Bizning ichimlik"], meal: "kechki" }), (e: any) => e.status === 404);
    const r = await svc.suggestExtrasFor(b, { dishId: osh.id, meal: "tushlik", kinds: ["meva"] });
    assert.equal(r.meva!.name, "Uzum");
  });
});
