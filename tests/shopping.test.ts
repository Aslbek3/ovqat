// Bozorlik ro'yxatini birlashtirish:  npm test
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { isWater, mergeShopping, normalizeName, planShoppingRows } from "../lib/shopping";

describe("bozorlik ro'yxatini birlashtirish", () => {
  test("bir xil nom va birlik — miqdorlar qo'shiladi", () => {
    const m = mergeShopping([
      { id: 1, name: "Piyoz", amount: 2, unit: "dona", bought: false },
      { id: 2, name: "piyoz", amount: 3, unit: "dona", bought: false },
      { id: 3, name: "Guruch", amount: 600, unit: "g", bought: false },
      { id: 4, name: "Guruch (devzira yoki lazer)", amount: 150, unit: "g", bought: false },
    ]);
    assert.equal(m.length, 2);
    assert.deepEqual(m.find((x) => x.name === "Piyoz")?.ids, [1, 2]);
    assert.equal(m.find((x) => x.name === "Piyoz")?.amount, 5);
    assert.equal(m.find((x) => x.name === "Guruch")?.amount, 750);
  });

  test("birliklar har xil bo'lsa — birlashtirilmaydi", () => {
    const m = mergeShopping([
      { id: 1, name: "Sarimsoq", amount: 3, unit: "tish", bought: false },
      { id: 2, name: "Sarimsoq", amount: 1, unit: "bosh", bought: false },
    ]);
    assert.equal(m.length, 2);
  });

  test("miqdorsiz (ta'bga ko'ra) qatorlar birlashadi va miqdorsiz qoladi", () => {
    const m = mergeShopping([
      { id: 1, name: "Tuz", amount: null, unit: "ta'bga ko'ra", bought: false },
      { id: 2, name: "Tuz", amount: null, unit: "ta'bga ko'ra", bought: false },
    ]);
    assert.equal(m.length, 1);
    assert.equal(m[0].amount, null);
    assert.deepEqual(m[0].ids, [1, 2]);
  });

  test("olingan va olinmagan alohida turadi; olinganlar oxirida; kim olgani ko'rinadi", () => {
    const m = mergeShopping([
      { id: 1, name: "Piyoz", amount: 2, unit: "dona", bought: true, boughtByName: "Sardor" },
      { id: 2, name: "Piyoz", amount: 3, unit: "dona", bought: false },
      { id: 3, name: "Non", amount: 1, unit: "dona", bought: false },
    ]);
    assert.deepEqual(m.map((x) => [x.name, x.bought]), [["Non", false], ["Piyoz", false], ["Piyoz", true]]);
    const bought = m.find((x) => x.bought)!;
    assert.equal(bought.boughtByName, "Sardor");
    assert.equal(bought.amount, 2, "olingan miqdor yangi ehtiyojga qo'shilmaydi");
  });

  test("nom normallashtirish va suv", () => {
    assert.equal(normalizeName("  Mol  go'shti (suyakli) "), "mol go'shti");
    assert.equal(isWater("Suv"), true);
    assert.equal(isWater("Qaynoq suv"), true);
    assert.equal(isWater("Suv (xamirga)"), true);
    assert.equal(isWater("Suvaq"), false);
  });
});

describe("rejadan bozorlik qatorlari", () => {
  const items = [
    { name: "Guruch", amount: 600, unit: "g" },
    { name: "Tuxum", amount: 4, unit: "dona" },
    { name: "Suv", amount: 900, unit: "ml" },
    { name: "Tuz", amount: null, unit: "ta'bga ko'ra" },
  ];
  test("kishi soniga qarab qayta hisoblanadi, suv tushmaydi", () => {
    const rows = planShoppingRows(items, 4, 6);
    assert.deepEqual(rows.map((r) => r.name), ["Guruch", "Tuxum", "Tuz"]);
    assert.equal(rows[0].amount, 900);
    assert.equal(rows[1].amount, 6);
    assert.equal(rows[2].amount, null);
  });
  test("asosiy kishi sonida o'zgarmaydi", () => {
    assert.equal(planShoppingRows(items, 4, 4)[0].amount, 600);
  });
});