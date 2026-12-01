// Avtomatik mahal va kunlik sessiya testlari:  npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { dayKey, mealForHour, mealNow } from "../lib/dates";
import { EMPTY_FILTERS, freshSession, restoreSession } from "../lib/filters";

describe("avtomatik mahal", () => {
  test("soat chegaralari: 05–11 nonushta, 11–16 tushlik, qolgani kechki", () => {
    const cases: [number, string][] = [
      [0, "kechki"],
      [4, "kechki"],
      [5, "nonushta"],
      [10, "nonushta"],
      [11, "tushlik"],
      [15, "tushlik"],
      [16, "kechki"],
      [23, "kechki"],
    ];
    for (const [h, meal] of cases) assert.equal(mealForHour(h), meal, `soat ${h}`);
  });

  test("Toshkent vaqti (UTC+5) bo'yicha hisoblanadi", () => {
    assert.equal(mealNow(new Date("2026-12-01T00:00:00Z")), "nonushta"); // 05:00
    assert.equal(mealNow(new Date("2026-12-01T05:59:00Z")), "nonushta"); // 10:59
    assert.equal(mealNow(new Date("2026-12-01T06:00:00Z")), "tushlik"); // 11:00
    assert.equal(mealNow(new Date("2026-12-01T10:59:00Z")), "tushlik"); // 15:59
    assert.equal(mealNow(new Date("2026-12-01T11:00:00Z")), "kechki"); // 16:00
    assert.equal(mealNow(new Date("2026-12-01T23:59:00Z")), "kechki"); // ertasi 04:59
  });

  test("yangi sessiyada mahal avtomatik tanlanadi", () => {
    const s = freshSession(new Date("2026-12-01T02:00:00Z")); // 07:00
    assert.deepEqual(s.filters.meals, ["nonushta"]);
    assert.equal(s.day, "2026-12-01");
  });
});

describe("filtrlar faqat bir kun saqlanadi", () => {
  const morning = new Date("2026-12-01T04:00:00Z"); // 09:00 nonushta
  const saved = {
    day: dayKey(morning),
    slot: "nonushta",
    filters: { ...EMPTY_FILTERS, meals: ["tushlik"], categories: ["suyuq"], have: [3], light: true },
    exclude: [5, 6],
    ignoreRecent: true,
  };

  test("o'sha kuni, o'sha mahalda — hammasi tiklanadi (foydalanuvchi tanlagan mahal ham)", () => {
    const s = restoreSession(saved, new Date("2026-12-01T05:00:00Z")); // 10:00
    assert.deepEqual(s.filters.meals, ["tushlik"]);
    assert.deepEqual(s.filters.categories, ["suyuq"]);
    assert.deepEqual(s.exclude, [5, 6]);
    assert.equal(s.ignoreRecent, true);
  });

  test("o'sha kuni, mahal o'zgarsa — faqat mahal yangilanadi", () => {
    const s = restoreSession(saved, new Date("2026-12-01T13:00:00Z")); // 18:00
    assert.deepEqual(s.filters.meals, ["kechki"]);
    assert.deepEqual(s.filters.categories, ["suyuq"]);
    assert.equal(s.filters.light, true);
  });

  test("ertasi kuni — hammasi tozalanadi", () => {
    const s = restoreSession(saved, new Date("2026-12-02T04:00:00Z"));
    assert.deepEqual(s.filters, { ...EMPTY_FILTERS, meals: ["nonushta"] });
    assert.deepEqual(s.exclude, []);
    assert.equal(s.ignoreRecent, false);
  });

  test("buzilgan ma'lumot — yangi sessiya", () => {
    for (const bad of [null, "x", 42, { day: "2026-12-01" }, { ...saved, filters: { meals: "x" } }]) {
      const s = restoreSession(bad, morning);
      assert.deepEqual(s.filters.meals, ["nonushta"]);
      assert.deepEqual(s.exclude, []);
    }
  });
});
