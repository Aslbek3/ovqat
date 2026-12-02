// Bot: xabar matnlari, kimga/qachon yuborilishi, inline 👍/👎 callback:  npm test
import { describe, test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { openKeyboard, parseVoteData, planMessage, readyMessage, voteData, voteKeyboard } from "../lib/bot-format";
import { addDays, dayKey, dayMonthUz, isQuietHour } from "../lib/dates";
import { createTestDb, toActor } from "./helpers/db";

type Call = { method: string; payload: Record<string, any> };
const calls: Call[] = [];
const sentTo = (method = "sendMessage") => calls.filter((c) => c.method === method).map((c) => String(c.payload.chat_id)).sort();

let db: ReturnType<typeof createTestDb>;
let prisma: typeof import("../lib/db").prisma;
let groups: typeof import("../lib/services/groups");
let plans: typeof import("../lib/services/plans");
let notify: typeof import("../lib/notify");
let handler: typeof import("../lib/bot-handler");
let bot: typeof import("../lib/bot");

const today = dayKey(new Date());
const noon = new Date(`${today}T07:00:00Z`); // Toshkentda 12:00
const night = new Date(`${today}T18:30:00Z`); // Toshkentda 23:30

let cook: ReturnType<typeof toActor>;
let ids: { dilnoza: number; sardor: number; aziza: number; bobur: number };
let dishId: number;

before(async () => {
  db = createTestDb();
  Object.assign(process.env, { BOT_USERNAME: "ovqat_bot", MINIAPP_SHORT_NAME: "app", APP_URL: "https://example.com", WEBHOOK_SECRET: "s3" });
  prisma = (await import("../lib/db")).prisma;
  groups = await import("../lib/services/groups");
  plans = await import("../lib/services/plans");
  notify = await import("../lib/notify");
  handler = await import("../lib/bot-handler");
  bot = await import("../lib/bot");
  bot.setBotApi(async (method, payload) => {
    calls.push({ method, payload: payload as Record<string, any> });
    return { ok: true };
  });

  dishId = (await prisma.dish.create({ data: { name: "Mastava", category: "suyuq", cookTime: 60, forDinner: true } })).id;
  const g = await groups.createGroup({ id: "1", name: "Dilnoza" }, "Karimovlar");
  const sardor = await groups.joinByCode({ id: "2", name: "Sardor" }, g.group.code); // notify = all
  const aziza = await groups.joinByCode({ id: "3", name: "Aziza" }, g.group.code);
  const bobur = await groups.joinByCode({ id: "4", name: "Bobur" }, g.group.code);
  await prisma.member.update({ where: { id: aziza.member.id }, data: { notify: "today" } });
  await prisma.member.update({ where: { id: bobur.member.id }, data: { notify: "off" } });
  cook = toActor(g.member);
  ids = { dilnoza: g.member.id, sardor: sardor.member.id, aziza: aziza.member.id, bobur: bobur.member.id };
});
beforeEach(() => void (calls.length = 0));
after(async () => {
  bot.setBotApi(null);
  await prisma.$disconnect();
  db.cleanup();
});

describe("xabar matnlari va tugmalar", () => {
  test("reja xabari: aynan kerakli ko'rinishda", () => {
    const p = { date: "2026-12-02", meal: "kechki" as const, dishName: "Mastava", cookName: "Dilnoza", groupName: "Karimovlar" };
    assert.equal(planMessage(p, "new", noon), "🍽 Kechki ovqat · 2-dekabr\n\n🍛 Taom: Mastava\n\n👩‍🍳 Dilnoza pishiryapti\n— Karimovlar menyusi");
    assert.equal(planMessage({ ...p, cookName: null, meal: "tushlik" }, "new", noon), "🍽 Tushlik ovqat · 2-dekabr\n\n🍛 Taom: Mastava\n\n— Karimovlar menyusi");
    assert.ok(planMessage(p, "changed", noon).startsWith("🔁 Reja o'zgardi\n🍽 Kechki ovqat"));
    assert.equal(readyMessage("Mastava"), "🍽 Ovqat tayyor — Mastava\nDasturxonga!");
  });

  test("inline tugmalar: 👍/👎 sonlari va «Ochish»; callback_data 64 baytdan kam", () => {
    const k = voteKeyboard(12, 3, 1, "https://t.me/ovqat_bot/app");
    assert.deepEqual(k.inline_keyboard[0].map((b) => b.text), ["👍 3", "👎 1"]);
    assert.deepEqual(k.inline_keyboard[0].map((b) => b.callback_data), ["v:12:1", "v:12:-1"]);
    assert.equal(k.inline_keyboard[1][0].url, "https://t.me/ovqat_bot/app");
    assert.ok(Buffer.byteLength(voteData(999999999999, -1)) <= 64);
    assert.deepEqual(openKeyboard("https://x").inline_keyboard[0][0].web_app, { url: "https://x" });
  });

  test("callback_data tahlili", () => {
    assert.deepEqual(parseVoteData("v:5:1"), { planId: 5, value: 1 });
    assert.deepEqual(parseVoteData("v:5:-1"), { planId: 5, value: -1 });
    for (const bad of ["v:5:2", "x:5:1", "v:a:1", "", null, undefined, "v:5:1;DROP"]) assert.equal(parseVoteData(bad), null);
  });

  test("tungi soatlar: 22:00–07:00 (Toshkent)", () => {
    const at = (h: string) => isQuietHour(new Date(`${today}T${h}:00+05:00`));
    assert.deepEqual(["21:59", "22:00", "03:00", "06:59", "07:00", "12:00"].map(at), [false, true, true, true, false, false]);
  });
});

describe("kimga xabar yuboriladi", () => {
  test("a) reja: o'zgartirgan odamga yuborilmaydi, sozlamasi 'off' ga yuborilmaydi; 'today' va 'all' ga boradi", async () => {
    const { plan } = await plans.setPlan(cook, { date: today, meal: "kechki", dishId, cookId: ids.dilnoza });
    await notify.notifyPlan(plan.id, "new", ids.dilnoza, noon);
    assert.deepEqual(sentTo(), ["2", "3"]);
    const msg = calls[0].payload;
    assert.equal(msg.text, `🍽 Kechki ovqat · ${dayMonthUz(today)}\n\n🍛 Taom: Mastava\n\n👩‍🍳 Dilnoza pishiryapti\n— Karimovlar menyusi`);
    assert.deepEqual(msg.reply_markup.inline_keyboard[0].map((b: any) => b.callback_data), [`v:${plan.id}:1`, `v:${plan.id}:-1`]);
    assert.ok(msg.reply_markup.inline_keyboard[1][0].url.startsWith("https://t.me/ovqat_bot/app"));
  });

  test("a) tungi soatda, va uzoq kunga reja uchun xabar yuborilmaydi", async () => {
    const { plan } = await plans.setPlan(cook, { date: today, meal: "kechki", dishId });
    await notify.notifyPlan(plan.id, "changed", ids.dilnoza, night);
    assert.equal(calls.length, 0);
    const far = await plans.setPlan(cook, { date: addDays(today, 4), meal: "kechki", dishId });
    await notify.notifyPlan(far.plan.id, "new", ids.dilnoza, noon);
    assert.equal(calls.length, 0);
    const tomorrow = await plans.setPlan(cook, { date: addDays(today, 1), meal: "tushlik", dishId });
    await notify.notifyPlan(tomorrow.plan.id, "new", ids.dilnoza, noon);
    assert.deepEqual(sentTo(), ["2", "3"]);
    assert.ok(calls[0].payload.text.startsWith(`🍽 Tushlik ovqat · ${dayMonthUz(addDays(today, 1))}`));
  });

  test("b) 'Ovqat tayyor': hammaga ('off' dan tashqari), tayyor qilgan odamga emas", async () => {
    const { plan } = await plans.setPlan(cook, { date: today, meal: "nonushta", dishId });
    await notify.notifyReady(plan.id, ids.dilnoza, noon);
    assert.deepEqual(sentTo(), ["2", "3"]);
    assert.ok(calls[0].payload.text.includes("Dasturxonga"));
    calls.length = 0;
    await notify.notifyReady(plan.id, ids.sardor, noon);
    assert.deepEqual(sentTo(), ["1", "3"]);
  });

  test("c) 'xohlayman' va yangi a'zo — faqat sozlamasi 'all' bo'lgan oshpazlarga", async () => {
    await prisma.member.update({ where: { id: ids.aziza }, data: { role: "oshpaz" } }); // aziza: oshpaz, lekin 'today'
    await notify.notifyWish(cook.groupId, "Mastava", ids.sardor, noon);
    assert.deepEqual(sentTo(), ["1"], "Dilnoza (oshpaz, all) — ha; Aziza (oshpaz, today) — yo'q; a'zolar — yo'q");
    assert.equal(calls[0].payload.text, "🙋 Sardor «Mastava»ni xohlayapti");
    calls.length = 0;
    await notify.notifyNewMember(cook.groupId, ids.sardor, noon);
    assert.deepEqual(sentTo(), ["1"]);
    calls.length = 0;
    await notify.notifyWish(cook.groupId, "Mastava", ids.dilnoza, night);
    assert.equal(calls.length, 0, "tungi soatda yuborilmaydi");
    await prisma.member.update({ where: { id: ids.aziza }, data: { role: "azo" } });
  });

  test("Telegram xatosi (bot bloklangan) boshqalarga yuborishga xalaqit bermaydi", async () => {
    bot.setBotApi(async (method, payload) => {
      calls.push({ method, payload: payload as Record<string, any> });
      if ((payload as any).chat_id === "2") throw new Error("Forbidden: bot was blocked by the user");
      return { ok: true };
    });
    const { plan } = await plans.setPlan(cook, { date: today, meal: "kechki", dishId });
    await notify.notifyPlan(plan.id, "new", ids.dilnoza, noon);
    assert.deepEqual(sentTo(), ["2", "3"]);
    bot.setBotApi(async (method, payload) => (calls.push({ method, payload: payload as Record<string, any> }), { ok: true }));
  });
});

describe("inline 👍/👎 callback (ilovani ochmasdan)", () => {
  const cb = (data: string, fromId: number, messageId = 7) => ({ callback_query: { id: `cb${fromId}-${messageId}`, data, from: { id: fromId }, message: { message_id: messageId, chat: { id: fromId } } } });
  const kb = () => calls.filter((c) => c.method === "editMessageReplyMarkup").at(-1)!.payload.reply_markup.inline_keyboard[0].map((b: any) => b.text);
  let planId: number;

  beforeEach(async () => {
    await prisma.planVote.deleteMany({});
    planId = (await prisma.plan.findFirstOrThrow({ where: { groupId: cook.groupId, meal: "kechki", date: today } })).id;
  });

  test("ovoz bazaga yoziladi, xabar ostidagi sonlar yangilanadi, callback javobi beriladi", async () => {
    await handler.handleUpdate(cb(`v:${planId}:1`, 2));
    const votes = await prisma.planVote.findMany({ where: { planId } });
    assert.deepEqual(votes.map((v) => [v.memberId, v.value]), [[ids.sardor, 1]]);
    assert.equal(calls.find((c) => c.method === "answerCallbackQuery")?.payload.callback_query_id, "cb2-7");
    const edit = calls.find((c) => c.method === "editMessageReplyMarkup")!;
    assert.deepEqual([edit.payload.chat_id, edit.payload.message_id], [2, 7]);
    assert.deepEqual(kb(), ["👍 1", "👎 0"]);

    calls.length = 0;
    await handler.handleUpdate(cb(`v:${planId}:1`, 3)); // Aziza ham 👍
    assert.deepEqual(kb(), ["👍 2", "👎 0"]);
    calls.length = 0;
    await handler.handleUpdate(cb(`v:${planId}:-1`, 2)); // Sardor fikrini o'zgartirdi
    assert.deepEqual(kb(), ["👍 1", "👎 1"]);
    // Ilovada ham ko'rinadi — kim bosgani bilan
    const dto = await plans.getPlan(cook, planId);
    assert.deepEqual(dto.up.map((v) => v.name), ["Aziza"]);
    assert.deepEqual(dto.down.map((v) => v.name), ["Sardor"]);
  });

  test("bir xil tugma qayta bosilsa — ovoz bekor qilinadi", async () => {
    await handler.handleUpdate(cb(`v:${planId}:-1`, 2));
    calls.length = 0;
    await handler.handleUpdate(cb(`v:${planId}:-1`, 2));
    assert.equal(await prisma.planVote.count({ where: { planId } }), 0);
    assert.deepEqual(kb(), ["👍 0", "👎 0"]);
    assert.equal(calls.find((c) => c.method === "answerCallbackQuery")?.payload.text, "Ovoz bekor qilindi");
  });

  test("oilada bo'lmagan yoki boshqa oila a'zosi ovoz bera olmaydi", async () => {
    const other = await groups.createGroup({ id: "50", name: "Begona" }, "Boshqalar");
    for (const from of [999, 50]) {
      calls.length = 0;
      await handler.handleUpdate(cb(`v:${planId}:1`, from));
      assert.equal(await prisma.planVote.count({ where: { planId } }), 0, `from=${from}`);
      assert.equal(calls.some((c) => c.method === "editMessageReplyMarkup"), false);
      assert.equal(calls.find((c) => c.method === "answerCallbackQuery")?.payload.show_alert, true);
    }
    await groups.leaveGroup(toActor(other.member));
  });

  test("noma'lum tugma, mavjud bo'lmagan reja va 'message is not modified' xatolari jim o'tadi", async () => {
    await handler.handleUpdate(cb("zzz", 2));
    assert.equal(calls.find((c) => c.method === "answerCallbackQuery")?.payload.text, "Noma'lum tugma");
    calls.length = 0;
    await handler.handleUpdate(cb("v:99999:1", 2));
    assert.equal(calls.find((c) => c.method === "answerCallbackQuery")?.payload.show_alert, true);
    bot.setBotApi(async (method, payload) => {
      calls.push({ method, payload: payload as Record<string, any> });
      if (method === "editMessageReplyMarkup") throw new Error("Bad Request: message is not modified");
      return { ok: true };
    });
    await assert.doesNotReject(handler.handleUpdate(cb(`v:${planId}:1`, 2)));
    bot.setBotApi(async (method, payload) => (calls.push({ method, payload: payload as Record<string, any> }), { ok: true }));
  });
});

describe("/start", () => {
  test("salom va web_app tugmasi; guruh chatida javob bermaydi", async () => {
    await handler.handleUpdate({ message: { text: "/start", chat: { id: 5, type: "private" }, from: { id: 5 } } });
    const m = calls.find((c) => c.method === "sendMessage")!;
    assert.equal(m.payload.chat_id, 5);
    assert.ok(m.payload.text.includes("Ovqat tanla"));
    assert.deepEqual(m.payload.reply_markup.inline_keyboard[0][0], { text: "🍽 Ochish", web_app: { url: "https://example.com" } });
    calls.length = 0;
    await handler.handleUpdate({ message: { text: "/start", chat: { id: -100, type: "group" } } });
    await handler.handleUpdate({ message: { text: "salom", chat: { id: 5, type: "private" } } });
    assert.equal(calls.length, 0);
  });
});