// Ulashish xizmati (savePreparedInlineMessage soxta bot bilan):  npm test
import { describe, test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createTestDb, toActor } from "./helpers/db";

type Call = { method: string; payload: Record<string, any> };
const calls: Call[] = [];

let db: ReturnType<typeof createTestDb>;
let prisma: typeof import("../lib/db").prisma;
let share: typeof import("../lib/services/share");
let bot: typeof import("../lib/bot");
let actorA: ReturnType<typeof toActor>;
let actorB: ReturnType<typeof toActor>;
let planA: number;
let planB: number;
let mode: "ok" | "fail" = "ok";

before(async () => {
  db = createTestDb();
  Object.assign(process.env, { BOT_USERNAME: "ovqat_bot", MINIAPP_SHORT_NAME: "app", APP_URL: "https://example.com" });
  prisma = (await import("../lib/db")).prisma;
  const groups = await import("../lib/services/groups");
  share = await import("../lib/services/share");
  bot = await import("../lib/bot");
  bot.setBotApi(async (method, payload) => {
    calls.push({ method, payload: payload as Record<string, any> });
    if (mode === "fail") throw new Error("Telegram boom");
    return { id: "prep-123", expiration_date: 1999999999 };
  });

  const ga = await groups.createGroup({ id: "11", name: "Dilnoza" }, "Karimovlar");
  const gb = await groups.createGroup({ id: "22", name: "Bobur" }, "Aliyevlar");
  actorA = toActor(ga.member);
  actorB = toActor(gb.member);
  const dish = await prisma.dish.create({ data: { name: "Osh", category: "quyuq", cookTime: 60, forDinner: true } });
  const tea = await prisma.dish.create({ data: { name: "Ko'k choy", category: "ichimlik", cookTime: 5 } });
  const a = await prisma.plan.create({ data: { groupId: actorA.groupId, date: "2026-12-02", meal: "kechki", dishId: dish.id, dishName: "Osh", drinkId: tea.id, cookId: actorA.memberId } });
  const b = await prisma.plan.create({ data: { groupId: actorB.groupId, date: "2026-12-02", meal: "kechki", dishId: dish.id, dishName: "Osh" } });
  planA = a.id;
  planB = b.id;
});
beforeEach(() => {
  calls.length = 0;
  mode = "ok";
});
after(async () => {
  bot.setBotApi(null);
  await prisma.$disconnect();
  db.cleanup();
});

describe("ulashish", () => {
  test("matn endpoint'i shablonni qaytaradi (qo'shimcha va oshpaz bilan)", async () => {
    const { text } = await share.planShareText(actorA, planA);
    assert.equal(text, "🍽 Kechki ovqat · 2-dekabr\n\n🍛 Taom: Osh\n🍵 Ichimlik: Ko'k choy\n\n👩‍🍳 Dilnoza pishiryapti\n— Karimovlar menyusi");
  });

  test("boshqa oilaning rejasi — 404, Telegram chaqirilmaydi", async () => {
    await assert.rejects(share.planShareText(actorA, planB), (e: any) => e.status === 404);
    await assert.rejects(share.sharePlan(actorA, planB), (e: any) => e.status === 404);
    assert.equal(calls.length, 0);
    await assert.rejects(share.sharePlan(actorA, "x"), (e: any) => e.status === 400);
  });

  test("a'zo (oshpaz emas) ham ulasha oladi; savePreparedInlineMessage to'g'ri parametrlar bilan", async () => {
    const member = { ...actorA, role: "azo" as const, isOwner: false, telegramId: "11" };
    const r = await share.sharePlan(member, planA);
    assert.deepEqual(r, { id: "prep-123" });
    assert.equal(calls.length, 1);
    const { method, payload } = calls[0];
    assert.equal(method, "savePreparedInlineMessage");
    assert.equal(payload.user_id, 11);
    assert.equal(payload.allow_user_chats, true);
    assert.equal(payload.result.type, "article");
    assert.ok(payload.result.id.length >= 1 && Buffer.byteLength(payload.result.id) <= 64);
    assert.ok(payload.result.title);
    assert.ok(payload.result.input_message_content.message_text.startsWith("🍽 Kechki ovqat · 2-dekabr"));
    assert.equal(payload.result.reply_markup.inline_keyboard[0][0].text, "🍽 Ochish");
    assert.ok(payload.result.reply_markup.inline_keyboard[0][0].url.startsWith("https://t.me/ovqat_bot/app"));
  });

  test("hafta: 7 kun, bo'sh kunlar «—», faqat o'z oilasi", async () => {
    const { text } = await share.weekShareText(actorA, "2026-12-02", "kechki");
    const lines = text.split("\n").filter((l) => /^[A-Z][a-z] \d+-dek: /.test(l));
    assert.equal(lines.length, 7);
    assert.equal(lines[0], "Ch 2-dek: Osh · Ko'k choy");
    assert.equal(lines[1], "Pa 3-dek: —");
    const other = await share.weekShareText(actorB, "2026-12-02", "kechki");
    assert.ok(other.text.includes("Ch 2-dek: Osh\n") && other.text.includes("— Aliyevlar menyusi"));
    await assert.rejects(share.weekShareText(actorA, "2026-13-99"), (e: any) => e.status === 400);
    await assert.rejects(share.weekShareText(actorA, "2026-12-02", "yarim-kecha"), (e: any) => e.status === 400);
    const r = await share.shareWeek(actorA, "2026-12-02", "kechki");
    assert.equal(r.id, "prep-123");
  });

  test("Telegram xatosi — 502 va o'zbekcha xabar (klient zaxiraga o'tadi)", async () => {
    mode = "fail";
    await assert.rejects(share.sharePlan(actorA, planA), (e: any) => e.status === 502 && /nusxalab/.test(e.message));
  });
});
