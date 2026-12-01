// Migration'dan keyin eski ma'lumot saqlanishini tekshiradi (retseptlar va guruhlar migratsiyalari).
// Vaqtinchalik SQLite bazada: avval eski migratsiyalar → ma'lumot yoziladi → yangi migratsiya → tekshiriladi.
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

const ROOT = resolve(import.meta.dirname, "..");
const MIGRATIONS = join(ROOT, "prisma", "migrations");
const PRISMA_CLI = join(ROOT, "node_modules", "prisma", "build", "index.js");
const all = readdirSync(MIGRATIONS).filter((d) => /^\d/.test(d)).sort();
const named = (suffix: string) => all.find((d) => d.endsWith(`_${suffix}`))!;

function makeDb(target: string, seed: (db: DatabaseSync) => void) {
  const dir = mkdtempSync(join(tmpdir(), "ovqat-mig-"));
  mkdirSync(join(dir, "prisma", "migrations"), { recursive: true });
  cpSync(join(ROOT, "prisma", "schema.prisma"), join(dir, "prisma", "schema.prisma"));
  cpSync(join(MIGRATIONS, "migration_lock.toml"), join(dir, "prisma", "migrations", "migration_lock.toml"));
  const deploy = () =>
    execFileSync(process.execPath, [PRISMA_CLI, "migrate", "deploy", "--schema", join(dir, "prisma", "schema.prisma")], {
      env: { ...process.env, DATABASE_URL: "file:./test.db", PRISMA_HIDE_UPDATE_MESSAGE: "1" },
      stdio: "pipe",
    });
  const copy = (m: string) => cpSync(join(MIGRATIONS, m), join(dir, "prisma", "migrations", m), { recursive: true });
  for (const m of all.filter((d) => d < target)) copy(m);
  deploy();
  const file = join(dir, "prisma", "test.db");
  const db = new DatabaseSync(file);
  seed(db);
  db.close();
  copy(target);
  deploy();
  return { file, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

const rows = (file: string, sql: string) => {
  const db = new DatabaseSync(file);
  const r = db.prepare(sql).all().map((x) => ({ ...x }));
  db.close();
  return r;
};

describe("3-bosqich migratsiyasi (retseptlar)", () => {
  let m: ReturnType<typeof makeDb>;
  before(() => {
    m = makeDb(named("recipes"), (db) => {
      const now = new Date("2026-11-20T10:00:00Z").getTime();
      db.exec(`
        INSERT INTO Ingredient (id, name, emoji, sort) VALUES (1, 'go''sht', '🥩', 0), (2, 'guruch', '🍚', 1);
        INSERT INTO Dish (id, name, category, cookTime, season, forBreakfast, forLunch, forDinner, isFavorite, isHidden, createdAt, updatedAt) VALUES
          (1, 'Osh (palov)', 'quyuq', 120, 'hamma', 0, 1, 1, 1, 0, ${now}, ${now}),
          (2, 'Mastava', 'suyuq', 60, 'qish', 0, 1, 1, 0, 1, ${now}, ${now}),
          (3, 'Omlet', 'quyuq', 10, 'hamma', 1, 0, 0, 0, 0, ${now}, ${now});
        INSERT INTO _DishToIngredient (A, B) VALUES (1, 1), (1, 2), (2, 1);
        INSERT INTO History (id, dishId, dishName, cookedAt, familyId, memberId) VALUES
          (1, 1, 'Osh (palov)', ${now}, NULL, NULL), (2, 2, 'Mastava', ${now - 864e5}, NULL, NULL), (3, NULL, 'O''chirilgan ovqat', ${now - 2 * 864e5}, NULL, NULL);
      `);
    });
  });
  after(() => m.cleanup());

  test("ovqatlar, ❤️ va 🚫 belgilari saqlangan; yangi maydonlar standart qiymatda", () => {
    assert.deepEqual(rows(m.file, "SELECT id, name, season, isFavorite, isHidden, servings, isVerified FROM Dish ORDER BY id"), [
      { id: 1, name: "Osh (palov)", season: "hamma", isFavorite: 1, isHidden: 0, servings: 4, isVerified: 0 },
      { id: 2, name: "Mastava", season: "qish", isFavorite: 0, isHidden: 1, servings: 4, isVerified: 0 },
      { id: 3, name: "Omlet", season: "hamma", isFavorite: 0, isHidden: 0, servings: 4, isVerified: 0 },
    ]);
  });

  test("tarix (o'chirilgan ovqat yozuvi ham) va filtr teglari saqlangan", () => {
    assert.deepEqual(rows(m.file, "SELECT id, dishId, dishName FROM History ORDER BY id"), [
      { id: 1, dishId: 1, dishName: "Osh (palov)" },
      { id: 2, dishId: 2, dishName: "Mastava" },
      { id: 3, dishId: null, dishName: "O'chirilgan ovqat" },
    ]);
    assert.deepEqual(rows(m.file, "SELECT A, B FROM _DishToIngredient ORDER BY A, B"), [{ A: 1, B: 1 }, { A: 1, B: 2 }, { A: 2, B: 1 }]);
  });
});

describe("4-bosqich migratsiyasi (guruhlar, a'zolar, rejalar)", () => {
  let m: ReturnType<typeof makeDb>;
  before(() => {
    m = makeDb(named("groups"), (db) => {
      const now = new Date("2026-11-20T10:00:00Z").getTime();
      db.exec(`
        INSERT INTO Ingredient (id, name, emoji, sort) VALUES (1, 'go''sht', '🥩', 0), (2, 'guruch', '🍚', 1);
        INSERT INTO Dish (id, name, category, cookTime, season, forBreakfast, forLunch, forDinner, isFavorite, isHidden, servings, isVerified, createdAt, updatedAt) VALUES
          (1, 'Osh (palov)', 'quyuq', 120, 'hamma', 0, 1, 1, 1, 0, 4, 1, ${now}, ${now}),
          (2, 'Mastava', 'suyuq', 60, 'qish', 0, 1, 1, 0, 1, 6, 0, ${now}, ${now});
        INSERT INTO _DishToIngredient (A, B) VALUES (1, 1), (1, 2), (2, 1);
        INSERT INTO RecipeIngredient (id, dishId, position, name, amount, unit) VALUES (1, 1, 0, 'Guruch', 600, 'g'), (2, 1, 1, 'Tuz', NULL, 'ta''bga ko''ra'), (3, 2, 0, 'Go''sht', 400, 'g');
        INSERT INTO RecipeStep (id, dishId, position, text, minutes) VALUES (1, 1, 0, 'Yuving', NULL), (2, 1, 1, 'Qovuring', 10), (3, 2, 0, 'Qaynating', 60);
        INSERT INTO History (id, dishId, dishName, cookedAt, familyId, memberId) VALUES
          (1, 1, 'Osh (palov)', ${now}, NULL, NULL), (2, 2, 'Mastava', ${now - 864e5}, NULL, NULL), (3, NULL, 'O''chirilgan ovqat', ${now - 2 * 864e5}, NULL, NULL);
      `);
    });
  });
  after(() => m.cleanup());

  test("ovqatlar va ❤️/🚫/✅ belgilari eski ustunlarda saqlangan (SUPERADMIN oilasiga ko'chirishga tayyor)", () => {
    assert.deepEqual(rows(m.file, "SELECT id, name, groupId, isFavorite, isHidden, isVerified, servings FROM Dish ORDER BY id"), [
      { id: 1, name: "Osh (palov)", groupId: null, isFavorite: 1, isHidden: 0, isVerified: 1, servings: 4 },
      { id: 2, name: "Mastava", groupId: null, isFavorite: 0, isHidden: 1, isVerified: 0, servings: 6 },
    ]);
    assert.deepEqual(rows(m.file, "SELECT A, B FROM _DishToIngredient ORDER BY A, B"), [{ A: 1, B: 1 }, { A: 1, B: 2 }, { A: 2, B: 1 }]);
  });

  test("retseptlar asosiy (groupId = NULL) bo'lib saqlangan", () => {
    assert.deepEqual(rows(m.file, "SELECT id, dishId, groupId, position, name, amount, unit FROM RecipeIngredient ORDER BY id"), [
      { id: 1, dishId: 1, groupId: null, position: 0, name: "Guruch", amount: 600, unit: "g" },
      { id: 2, dishId: 1, groupId: null, position: 1, name: "Tuz", amount: null, unit: "ta'bga ko'ra" },
      { id: 3, dishId: 2, groupId: null, position: 0, name: "Go'sht", amount: 400, unit: "g" },
    ]);
    assert.deepEqual(rows(m.file, "SELECT id, dishId, groupId, text, minutes FROM RecipeStep ORDER BY id"), [
      { id: 1, dishId: 1, groupId: null, text: "Yuving", minutes: null },
      { id: 2, dishId: 1, groupId: null, text: "Qovuring", minutes: 10 },
      { id: 3, dishId: 2, groupId: null, text: "Qaynating", minutes: 60 },
    ]);
  });

  test("tarix saqlangan (oilasiz — superadmin oilasi yaratilganda unga o'tadi)", () => {
    assert.deepEqual(rows(m.file, "SELECT id, dishId, dishName, groupId, memberId FROM History ORDER BY id"), [
      { id: 1, dishId: 1, dishName: "Osh (palov)", groupId: null, memberId: null },
      { id: 2, dishId: 2, dishName: "Mastava", groupId: null, memberId: null },
      { id: 3, dishId: null, dishName: "O'chirilgan ovqat", groupId: null, memberId: null },
    ]);
  });

  test("yangi jadvallar bor, tashqi kalitlar butun, cascade ishlaydi", () => {
    const db = new DatabaseSync(m.file);
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name as string);
    for (const t of ["Group", "Member", "MemberDishPref", "GroupDishState", "Plan", "PlanVote", "Wish", "ShoppingItem"]) assert.ok(tables.includes(t), `${t} jadvali`);
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
    db.exec("PRAGMA foreign_keys = ON");
    db.exec(`INSERT INTO "Group" (id, name, type, code) VALUES (1, 'Oila', 'oila', 'ABC234')`);
    db.exec(`INSERT INTO Member (id, groupId, telegramId, name, role) VALUES (1, 1, '5', 'A', 'oshpaz')`);
    db.exec(`INSERT INTO History (id, dishId, dishName, cookedAt, groupId, memberId) VALUES (10, 1, 'X', 1, 1, 1)`);
    db.exec(`DELETE FROM "Group" WHERE id = 1`);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM Member").get()?.n, 0, "oila o'chsa a'zolar ham o'chadi");
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM History WHERE id = 10").get()?.n, 0, "oila tarixi ham o'chadi");
    db.exec("DELETE FROM Dish WHERE id = 1");
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM RecipeStep WHERE dishId = 1").get()?.n, 0, "taom o'chsa retsepti ham o'chadi");
    assert.equal(db.prepare("SELECT dishId FROM History WHERE id = 1").get()?.dishId, null, "taom o'chsa tarix yozuvi qoladi");
    db.close();
  });
});
describe("5-bosqich migratsiyasi (narx darajasi, uydagi mahsulotlar)", () => {
  let m: ReturnType<typeof makeDb>;
  before(() => {
    m = makeDb(named("pantry_price"), (db) => {
      const now = new Date("2026-12-01T10:00:00Z").getTime();
      db.exec(`
        INSERT INTO "Group" (id, name, type, code) VALUES (1, 'Karimovlar', 'oila', 'ABC234');
        INSERT INTO Member (id, groupId, telegramId, name, isOwner, role, notify) VALUES (1, 1, '101', 'Dilnoza', 1, 'oshpaz', 'all'), (2, 1, '102', 'Sardor', 0, 'azo', 'today');
        INSERT INTO Ingredient (id, name, emoji, sort) VALUES (1, 'go''sht', '🥩', 0), (2, 'guruch', '🍚', 1);
        INSERT INTO Dish (id, name, groupId, category, cookTime, season, forLunch, forDinner, isFavorite, isHidden, servings, isVerified, createdAt, updatedAt) VALUES
          (1, 'Osh (palov)', NULL, 'quyuq', 120, 'hamma', 1, 1, 1, 0, 4, 1, ${now}, ${now}),
          (2, 'Buvimning oshi', 1, 'quyuq', 90, 'hamma', 1, 0, 0, 0, 6, 0, ${now}, ${now});
        INSERT INTO _DishToIngredient (A, B) VALUES (1, 1), (1, 2);
        INSERT INTO RecipeIngredient (id, dishId, groupId, position, name, amount, unit) VALUES (1, 1, NULL, 0, 'Guruch', 600, 'g'), (2, 1, 1, 0, 'Guruch', 900, 'g');
        INSERT INTO MemberDishPref (memberId, dishId, isFavorite, isHidden) VALUES (1, 1, 1, 0), (2, 1, 0, 1);
        INSERT INTO GroupDishState (groupId, dishId, isVerified, servings) VALUES (1, 1, 1, 6);
        INSERT INTO Plan (id, groupId, date, meal, dishId, dishName, setById, cookId, people, status, createdAt, updatedAt) VALUES (1, 1, '2026-12-02', 'kechki', 1, 'Osh (palov)', 1, 1, 3, 'rejada', ${now}, ${now});
        INSERT INTO PlanVote (planId, memberId, value) VALUES (1, 2, 1);
        INSERT INTO Wish (groupId, dishId, memberId, createdAt) VALUES (1, 1, 2, ${now});
        INSERT INTO ShoppingItem (groupId, planId, name, amount, unit, bought, createdAt) VALUES (1, 1, 'Guruch', 600, 'g', 0, ${now});
        INSERT INTO History (id, dishId, dishName, cookedAt, groupId, memberId) VALUES (1, 1, 'Osh (palov)', ${now}, 1, 1);
      `);
    });
  });
  after(() => m.cleanup());

  test("oilalar, a'zolar, rejalar, ovozlar, so'rovlar, bozorlik va tarix saqlangan", () => {
    const count = (t: string) => rows(m.file, `SELECT COUNT(*) AS n FROM "${t}"`)[0].n;
    assert.deepEqual(["Group", "Member", "Plan", "PlanVote", "Wish", "ShoppingItem", "History", "MemberDishPref", "GroupDishState"].map(count), [1, 2, 1, 1, 1, 1, 1, 2, 1]);
    assert.deepEqual(rows(m.file, "SELECT name, role, notify FROM Member ORDER BY id"), [
      { name: "Dilnoza", role: "oshpaz", notify: "all" },
      { name: "Sardor", role: "azo", notify: "today" },
    ]);
  });

  test("taomlar saqlangan; narx darajasi «o'rtacha» (2) standart; oilaning o'z taomi va retsept override'i joyida", () => {
    assert.deepEqual(rows(m.file, "SELECT id, name, groupId, isFavorite, isVerified, servings, priceLevel FROM Dish ORDER BY id"), [
      { id: 1, name: "Osh (palov)", groupId: null, isFavorite: 1, isVerified: 1, servings: 4, priceLevel: 2 },
      { id: 2, name: "Buvimning oshi", groupId: 1, isFavorite: 0, isVerified: 0, servings: 6, priceLevel: 2 },
    ]);
    assert.deepEqual(rows(m.file, "SELECT groupId, amount FROM RecipeIngredient ORDER BY id"), [{ groupId: null, amount: 600 }, { groupId: 1, amount: 900 }]);
    assert.deepEqual(rows(m.file, "SELECT A, B FROM _DishToIngredient ORDER BY B"), [{ A: 1, B: 1 }, { A: 1, B: 2 }]);
  });

  test("PantryItem jadvali ishlaydi: takrorlanmaydi, oila o'chsa o'chadi", () => {
    const db = new DatabaseSync(m.file);
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
    db.exec("PRAGMA foreign_keys = ON");
    db.exec(`INSERT INTO PantryItem (groupId, ingredientId) VALUES (1, 1), (1, 2)`);
    assert.throws(() => db.exec(`INSERT INTO PantryItem (groupId, ingredientId) VALUES (1, 1)`), /UNIQUE/);
    db.exec(`DELETE FROM "Group" WHERE id = 1`);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM PantryItem").get()?.n, 0);
    db.close();
  });
});