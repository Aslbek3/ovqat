// Retsept: miqdorni qayta hisoblash, yaxlitlash, validatsiya va seed ma'lumotlari:  npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { UNITS, formatAmount, parseRecipeInput, roundNice, scaleAmount } from "../lib/recipe";
import { RECIPES, parseSeedRecipe } from "../prisma/recipes";
import { DISHES } from "../prisma/seed-data";

/** Teg → retseptda qanday nomlar bilan uchrashi mumkin */
const TAG_ALIASES: Record<string, string[]> = {
  "go'sht": ["go'sht", "qiyma"],
  kolbasa: ["kolbasa", "sosiska"],
  "ko'kat": ["ko'kat", "shivit", "kashnich", "rayhon", "ko'k piyoz"],
  makaron: ["makaron", "spagetti", "vermishel", "lapsha"],
};

const show = (amount: number | null, unit: string, from: number, to: number) => formatAmount(scaleAmount(amount, unit, from, to), unit);

describe("miqdorni qayta hisoblash", () => {
  test("asosiy kishi sonida miqdor o'zgarmaydi", () => {
    assert.equal(scaleAmount(600, "g", 4, 4), 600);
    assert.equal(scaleAmount(0.5, "choy qoshiq", 4, 4), 0.5);
  });

  test("dona — butun songa, kamida 1 (0.5 dona tuxum emas)", () => {
    assert.equal(scaleAmount(1, "dona", 4, 1), 1); // 0.25 → 1
    assert.equal(scaleAmount(2, "dona", 4, 1), 1); // 0.5 → 1
    assert.equal(scaleAmount(6, "dona", 4, 2), 3);
    assert.equal(scaleAmount(5, "dona", 4, 3), 4); // 3.75 → 4
    assert.equal(scaleAmount(3, "dona", 4, 10), 8); // 7.5 → 8
    assert.equal(scaleAmount(3, "tish", 4, 1), 1);
    assert.equal(scaleAmount(1, "bosh", 4, 6), 2); // 1.5 → 2
  });

  test("qoshiq va bog' — yarimtalikkacha, kamida ½", () => {
    assert.equal(scaleAmount(1, "osh qoshiq", 4, 6), 1.5);
    assert.equal(scaleAmount(1, "osh qoshiq", 4, 1), 0.5); // 0.25 → ½
    assert.equal(scaleAmount(1, "choy qoshiq", 4, 7), 2); // 1.75 → 2
    assert.equal(show(1, "osh qoshiq", 4, 6), "1½ osh qoshiq");
    assert.equal(show(1, "bog'", 4, 2), "½ bog'");
  });

  test("gramm/millilitr — o'lchamga qarab qadam bilan", () => {
    assert.equal(scaleAmount(600, "g", 4, 3), 450);
    assert.equal(scaleAmount(500, "g", 4, 3), 380); // 375 → 380
    assert.equal(scaleAmount(150, "g", 4, 1), 40); // 37.5 → 40
    assert.equal(scaleAmount(7, "g", 4, 1), 2); // 1.75 → 2
    assert.equal(scaleAmount(1000, "g", 4, 5), 1250);
    assert.equal(scaleAmount(1000, "g", 3, 4), 1350); // 1333 → 1350
    assert.equal(roundNice(0.2, "g"), 1, "kamida 1 g");
  });

  test("kg / l ga aylantirib ko'rsatish", () => {
    assert.equal(show(1000, "g", 4, 5), "1,25 kg");
    assert.equal(show(2000, "ml", 4, 5), "2,5 l");
    assert.equal(show(2000, "ml", 4, 4), "2 l");
    assert.equal(show(600, "g", 4, 4), "600 g");
  });

  test("ta'bga ko'ra — miqdorsiz qoladi", () => {
    assert.equal(scaleAmount(null, "ta'bga ko'ra", 4, 8), null);
    assert.equal(show(null, "ta'bga ko'ra", 4, 8), "ta'bga ko'ra");
  });

  test("hech qachon 0 yoki manfiy bo'lmaydi", () => {
    for (const unit of UNITS.filter((u) => u !== "ta'bga ko'ra"))
      for (const amount of [0.1, 0.5, 1, 3, 250])
        for (let to = 1; to <= 10; to++) assert.ok(scaleAmount(amount, unit, 4, to)! > 0, `${amount} ${unit} → ${to} kishi`);
  });
});

describe("retsept validatsiyasi", () => {
  test("to'g'ri ma'lumot, bo'sh qatorlar tashlanadi, vergul qabul qilinadi", () => {
    const r = parseRecipeInput({
      servings: 4,
      items: [
        { name: " Guruch ", amount: "1,5", unit: "stakan" },
        { name: "", amount: "", unit: "g" },
        { name: "Tuz", amount: "", unit: "ta'bga ko'ra" },
      ],
      steps: [{ text: "Yuving", minutes: null }, { text: "  " }, { text: "Qaynating", minutes: 20 }],
    });
    assert.ok(r.ok);
    if (r.ok) {
      assert.deepEqual(r.data.items, [
        { name: "Guruch", amount: 1.5, unit: "stakan" },
        { name: "Tuz", amount: null, unit: "ta'bga ko'ra" },
      ]);
      assert.deepEqual(r.data.steps, [
        { text: "Yuving", minutes: null },
        { text: "Qaynating", minutes: 20 },
      ]);
    }
  });

  test("xatolar", () => {
    assert.equal(parseRecipeInput({ servings: 0, items: [], steps: [] }).ok, false);
    assert.equal(parseRecipeInput({ servings: 11, items: [], steps: [] }).ok, false);
    assert.equal(parseRecipeInput({ servings: 4, items: [{ name: "Un", amount: "", unit: "g" }], steps: [] }).ok, false);
    assert.equal(parseRecipeInput({ servings: 4, items: [{ name: "Un", amount: 5, unit: "kg-xato" }], steps: [] }).ok, false);
    assert.equal(parseRecipeInput({ servings: 4, items: [], steps: [{ text: "X", minutes: 0 }] }).ok, false);
  });
});

describe("seed retseptlari", () => {
  const names = DISHES.map((d) => d[0]);

  test("107 ta taomning hammasiga retsept bor, ortiqchasi yo'q", () => {
    assert.equal(names.length, 107);
    assert.deepEqual(names.filter((n) => !RECIPES[n]), []);
    assert.deepEqual(Object.keys(RECIPES).filter((n) => !names.includes(n)), []);
  });

  test("har retseptda 4–10 qadam, to'g'ri birliklar va miqdorlar", () => {
    for (const [name, raw] of Object.entries(RECIPES)) {
      const r = parseSeedRecipe(raw);
      assert.ok(r.steps.length >= 4 && r.steps.length <= 10, `${name}: ${r.steps.length} qadam`);
      assert.ok(r.items.length >= 2, `${name}: masalliq kam`);
      for (const it of r.items) {
        assert.ok((UNITS as readonly string[]).includes(it.unit), `${name}: noma'lum birlik "${it.unit}"`);
        if (it.unit === "ta'bga ko'ra") assert.equal(it.amount, null, `${name}: ${it.name}`);
        else assert.ok(it.amount! > 0 && Number.isFinite(it.amount), `${name}: ${it.name} miqdori`);
        if (["dona", "tish", "bosh", "bo'lak", "chimdim"].includes(it.unit))
          assert.ok(Number.isInteger(it.amount), `${name}: ${it.name} — kasr ${it.unit}`);
      }
      for (const st of r.steps) {
        assert.ok(st.text.length > 5, `${name}: bo'sh qadam`);
        if (st.minutes !== null) assert.ok(st.minutes >= 1 && st.minutes <= 600, `${name}: daqiqa ${st.minutes}`);
      }
      // Filtr teglari (go'sht, un, ...) retsept masalliqlarida ham bo'lishi kerak
      const row = DISHES.find((d) => d[0] === name)!;
      const itemNames = r.items.map((i) => i.name.toLowerCase());
      const has = (word: string) =>
        itemNames.some((n) => n.startsWith(word) || n.includes(` ${word}`) || n.includes(`(${word}`));
      for (const tag of row[5].split(",")) {
        const words = TAG_ALIASES[tag] ?? [tag];
        assert.ok(words.some(has), `${name}: "${tag}" tegi retsept masalliqlarida yo'q`);
      }
    }
  });
});
