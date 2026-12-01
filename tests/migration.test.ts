// Migration'dan keyin eski ma'lumot (tarix, sevimlilar, yashirilganlar, teglar) saqlanishini tekshiradi.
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
const RECIPES_MIGRATION = readdirSync(MIGRATIONS).find((d) => d.endsWith("_recipes"))!;
const PRISMA_CLI = join(ROOT, "node_modules", "prisma", "build", "index.js");

let dir = "";
const dbFile = () => join(dir, "prisma", "test.db");

function deploy() {
  execFileSync(process.execPath, [PRISMA_CLI, "migrate", "deploy", "--schema", join(dir, "prisma", "schema.prisma")], {
    env: { ...process.env, DATABASE_URL: "file:./test.db", PRISMA_HIDE_UPDATE_MESSAGE: "1" },
    stdio: "pipe",
  });
}

function copyMigration(name: string) {
  cpSync(join(MIGRATIONS, name), join(dir, "prisma", "migrations", name), { recursive: true });
}

describe("3-bosqich migratsiyasi (retseptlar)", () => {
  before(() => {
    dir = mkdtempSync(join(tmpdir(), "ovqat-mig-"));
    mkdirSync(join(dir, "prisma", "migrations"), { recursive: true });
    cpSync(join(ROOT, "prisma", "schema.prisma"), join(dir, "prisma", "schema.prisma"));
    cpSync(join(MIGRATIONS, "migration_lock.toml"), join(dir, "prisma", "migrations", "migration_lock.toml"));

    // 1) Retseptlargacha bo'lgan migratsiyalar
    for (const m of readdirSync(MIGRATIONS).filter((d) => d !== RECIPES_MIGRATION && d.includes("_")).sort()) copyMigration(m);
    deploy();

    // 2) "Eski" ma'lumot
    const db = new DatabaseSync(dbFile());
    const now = new Date("2026-11-20T10:00:00Z").getTime();
    db.exec(`
      INSERT INTO Ingredient (id, name, emoji, sort) VALUES (1, 'go''sht', '🥩', 0), (2, 'guruch', '🍚', 1);
      INSERT INTO Dish (id, name, category, cookTime, season, forBreakfast, forLunch, forDinner, isFavorite, isHidden, createdAt, updatedAt) VALUES
        (1, 'Osh (palov)', 'quyuq', 120, 'hamma', 0, 1, 1, 1, 0, ${now}, ${now}),
        (2, 'Mastava', 'suyuq', 60, 'qish', 0, 1, 1, 0, 1, ${now}, ${now}),
        (3, 'Omlet', 'quyuq', 10, 'hamma', 1, 0, 0, 0, 0, ${now}, ${now});
      INSERT INTO _DishToIngredient (A, B) VALUES (1, 1), (1, 2), (2, 1);
      INSERT INTO History (id, dishId, dishName, cookedAt, familyId, memberId) VALUES
        (1, 1, 'Osh (palov)', ${now}, NULL, NULL),
        (2, 2, 'Mastava', ${now - 864e5}, NULL, NULL),
        (3, NULL, 'O''chirilgan ovqat', ${now - 2 * 864e5}, NULL, NULL);
    `);
    db.close();

    // 3) Yangi migratsiya
    copyMigration(RECIPES_MIGRATION);
    deploy();
  });

  after(() => rmSync(dir, { recursive: true, force: true }));

  test("ovqatlar, ❤️ va 🚫 belgilari saqlangan; yangi maydonlar standart qiymatda", () => {
    const db = new DatabaseSync(dbFile());
    const rows = db.prepare("SELECT id, name, season, isFavorite, isHidden, servings, isVerified FROM Dish ORDER BY id").all();
    db.close();
    assert.deepEqual(
      rows.map((r) => ({ ...r })),
      [
        { id: 1, name: "Osh (palov)", season: "hamma", isFavorite: 1, isHidden: 0, servings: 4, isVerified: 0 },
        { id: 2, name: "Mastava", season: "qish", isFavorite: 0, isHidden: 1, servings: 4, isVerified: 0 },
        { id: 3, name: "Omlet", season: "hamma", isFavorite: 0, isHidden: 0, servings: 4, isVerified: 0 },
      ],
    );
  });

  test("tarix (shu jumladan o'chirilgan ovqat yozuvi) saqlangan", () => {
    const db = new DatabaseSync(dbFile());
    const rows = db.prepare("SELECT id, dishId, dishName FROM History ORDER BY id").all();
    db.close();
    assert.deepEqual(
      rows.map((r) => ({ ...r })),
      [
        { id: 1, dishId: 1, dishName: "Osh (palov)" },
        { id: 2, dishId: 2, dishName: "Mastava" },
        { id: 3, dishId: null, dishName: "O'chirilgan ovqat" },
      ],
    );
  });

  test("filtr teglari (ovqat ↔ masalliq) saqlangan", () => {
    const db = new DatabaseSync(dbFile());
    const rows = db.prepare("SELECT A, B FROM _DishToIngredient ORDER BY A, B").all();
    db.close();
    assert.deepEqual(rows.map((r) => ({ ...r })), [
      { A: 1, B: 1 },
      { A: 1, B: 2 },
      { A: 2, B: 1 },
    ]);
  });

  test("retsept jadvallari yaratilgan, tashqi kalitlar butun", () => {
    const db = new DatabaseSync(dbFile());
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map((r) => r.name);
    const fk = db.prepare("PRAGMA foreign_key_check").all();
    db.exec("PRAGMA foreign_keys = ON");
    db.exec("INSERT INTO RecipeStep (dishId, position, text, minutes) VALUES (1, 0, 'Test', 5)");
    db.exec("DELETE FROM Dish WHERE id = 1"); // cascade → qadam o'chadi, tarix dishId → NULL
    const steps = db.prepare("SELECT COUNT(*) AS n FROM RecipeStep").get();
    const hist = db.prepare("SELECT dishId FROM History WHERE id = 1").get();
    db.close();
    assert.ok(tables.includes("RecipeIngredient") && tables.includes("RecipeStep"));
    assert.deepEqual(fk, []);
    assert.equal(steps?.n, 0, "ovqat o'chsa retsept ham o'chadi");
    assert.equal(hist?.dishId, null, "ovqat o'chsa tarix yozuvi qoladi");
  });
});
