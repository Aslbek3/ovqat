// Menyu xabari shabloni (sof funksiyalar):  npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { planTemplate, weekTemplate } from "../lib/menu-message";
import { dayMonthUz, monthNameUz } from "../lib/dates";

const base = { date: "2026-12-02", meal: "kechki" as const, dishName: "Osh", groupName: "Karimovlar" };

describe("planTemplate", () => {
  test("hamma maydon", () => {
    assert.equal(
      planTemplate({ ...base, drinkName: "Ko'k choy", fruitName: "Olma", dessertName: "Muzqaymoq", cookName: "Dilnoza" }),
      "🍽 Kechki ovqat · 2-dekabr\n\n🍛 Taom: Osh\n🍵 Ichimlik: Ko'k choy\n🍎 Meva: Olma\n🍨 Desert: Muzqaymoq\n\n👩‍🍳 Dilnoza pishiryapti\n— Karimovlar menyusi",
    );
  });

  test("oshpazsiz va qo'shimchasiz", () => {
    assert.equal(planTemplate(base), "🍽 Kechki ovqat · 2-dekabr\n\n🍛 Taom: Osh\n\n— Karimovlar menyusi");
  });

  test("faqat oshpaz", () => {
    assert.equal(planTemplate({ ...base, cookName: "Dilnoza" }), "🍽 Kechki ovqat · 2-dekabr\n\n🍛 Taom: Osh\n\n👩‍🍳 Dilnoza pishiryapti\n— Karimovlar menyusi");
  });

  test("qo'shimchalarning bir qismi (faqat meva va desert)", () => {
    const t = planTemplate({ ...base, meal: "tushlik", fruitName: "Uzum", dessertName: "Pishiriq", drinkName: null, cookName: "" });
    assert.equal(t, "🍽 Tushlik ovqat · 2-dekabr\n\n🍛 Taom: Osh\n🍎 Meva: Uzum\n🍨 Desert: Pishiriq\n\n— Karimovlar menyusi");
    assert.ok(!t.includes("Ichimlik") && !t.includes("pishiryapti"));
  });

  test("mahal nomlari", () => {
    assert.ok(planTemplate({ ...base, meal: "nonushta" }).startsWith("🍽 Nonushta ovqat"));
    assert.ok(planTemplate({ ...base, meal: "tushlik" }).startsWith("🍽 Tushlik ovqat"));
  });

  test("har bir oy nomi o'zbekcha", () => {
    const names = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
    names.forEach((n, i) => {
      assert.equal(monthNameUz(i + 1), n);
      assert.equal(dayMonthUz(`2026-${String(i + 1).padStart(2, "0")}-05`), `5-${n}`);
      assert.ok(planTemplate({ ...base, date: `2026-${String(i + 1).padStart(2, "0")}-15` }).includes(`· 15-${n}\n`));
    });
  });

  test("bo'sh qatorlar ikkilanmaydi va oxirida osilib qolmaydi", () => {
    const combos: Partial<Parameters<typeof planTemplate>[0]>[] = [{}, { cookName: "A" }, { drinkName: "B" }, { drinkName: "B", cookName: "A" }, { dessertName: "C", fruitName: "D", cookName: "A" }];
    for (const c of combos) {
      const t = planTemplate({ ...base, ...c });
      assert.ok(!t.includes("\n\n\n"), t);
      assert.ok(!t.endsWith("\n") && !t.startsWith("\n"), t);
      assert.ok(t.endsWith("— Karimovlar menyusi"));
    }
  });
});

describe("weekTemplate", () => {
  const days = ["2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08"].map((date, i) => ({
    date,
    dishName: i === 2 ? null : `Taom${i}`,
    drinkName: i === 0 ? "Ko'k choy" : undefined,
  }));

  test("7 ta qator, sarlavha va imzo", () => {
    const t = weekTemplate({ groupName: "Karimovlar", meal: "kechki", days });
    const lines = t.split("\n");
    assert.equal(lines[0], "🗓 Haftalik menyu · Kechki");
    assert.equal(lines.at(-1), "— Karimovlar menyusi");
    const dayLines = lines.filter((l) => /^[A-Z][a-z] \d+-[a-z]{3}: /.test(l));
    assert.equal(dayLines.length, 7);
    assert.equal(dayLines[0], "Ch 2-dek: Taom0 · Ko'k choy");
    assert.equal(dayLines[2], "Pa 4-dek: —".replace("Pa", "Ju"));
    assert.ok(!t.includes("\n\n\n"));
  });

  test("mahalsiz sarlavha", () => {
    assert.equal(weekTemplate({ groupName: "X", days }).split("\n")[0], "🗓 Haftalik menyu");
  });
});
