// Bot chat buyruqlari (/ovqat, /bugun, /bozorlik, /qidir) va ularning callback tugmalari:  npm test
import { describe, test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { dishCardText, nextData, parseIdList, recipeText, shoppingView } from "../lib/bot-format";
import { dayKey } from "../lib/dates";
import { createTestDb, toActor } from "./helpers/db";

type Call = { method: string; payload: Record<string, any> };
const calls: Call[] = [];
const last = (method: string) => calls.filter((c) => c.method === method).at(-1)!;
const texts = () => calls.filter((c) => c.method === "sendMessage").map((c) => c.payload.text as string);
const buttons = (c: Call) => (c.payload.reply_markup?.inline_keyboard ?? []).flat() as { text: string; callback_data?: string; web_app?: { url: string }; url?: string }[];

let db: ReturnType<typeof createTestDb>;
let prisma: typeof import("../lib/db").prisma;
let groups: typeof import("../lib/services/groups");
let plans: typeof import("../lib/services/plans");
let shopping: typeof import("../lib/services/shopping");
let dishesSvc: typeof import("../lib/services/dishes");
let pantry: typeof import("../lib/services/pantry");
let handler: typeof import("../lib/bot-handler");
let cmds: typeof import("../lib/bot-commands");
let bot: typeof import("../lib/bot");

const today = dayKey(new Date());
const CHAT = (id: number) => ({ id, type: "private" });
const say = (id: number, text: string) => handler.handleUpdate({ message: { text, chat: CHAT(id), from: { id } } });
const press = (id: number, data: string, messageId = 5) => handler.handleUpdate({ callback_query: { id: `q${id}-${messageId}`, data, from: { id }, message: { message_id: messageId, chat: { id } } } });

let cook: ReturnType<typeof toActor>, member: ReturnType<typeof toActor>;
let d: Record<string, { id: number }>;

before(async () => {
  db = createTestDb();
  Object.assign(process.env, { BOT_USERNAME: "ovqat_bot", MINIAPP_SHORT_NAME: "app", APP_URL: "https://example.com", WEBHOOK_SECRET: "s" });
  prisma = (await import("../lib/db")).prisma;
  groups = await import("../lib/services/groups");
  plans = await import("../lib/services/plans");
  shopping = await import("../lib/services/shopping");
  dishesSvc = await import("../lib/services/dishes");
  pantry = await import("../lib/services/pantry");
  handler = await import("../lib/bot-handler");
  cmds = await import("../lib/bot-commands");
  bot = await import("../lib/bot");
  bot.setBotApi(async (method, payload) => (calls.push({ method, payload: payload as Record<string, any> }), { ok: true }));

  const tag = async (name: string, sort: number) => (await prisma.ingredient.create({ data: { name, emoji: "", sort } })).id;
  const [goshtId, guruchId, tuxumId, unId] = [await tag("go'sht", 0), await tag("guruch", 1), await tag("tuxum", 2), await tag("un", 3)];
  const mk = (name: string, tags: number[], price: number, cat = "quyuq") =>
    prisma.dish.create({ data: { name, category: cat, cookTime: 40, forDinner: true, forLunch: true, priceLevel: price, ingredients: { connect: tags.map((id) => ({ id })) } } });
  d = {
    osh: await mk("Osh (palov)", [goshtId, guruchId], 3),
    omlet: await mk("Omlet", [tuxumId], 1),
    mastava: await mk("Mastava", [goshtId, guruchId], 2, "suyuq"),
    lagmon: await mk("Lag'mon", [goshtId, unId], 3, "xamirli"),
  };
  await prisma.recipeIngredient.createMany({ data: [{ dishId: d.omlet.id, groupId: null, position: 0, name: "Tuxum", amount: 6, unit: "dona" }, { dishId: d.omlet.id, groupId: null, position: 1, name: "Tuz", amount: null, unit: "ta'bga ko'ra" }] });
  await prisma.recipeStep.createMany({ data: [{ dishId: d.omlet.id, groupId: null, position: 0, text: "Tuxumni ko'pirting", minutes: null }, { dishId: d.omlet.id, groupId: null, position: 1, text: "Pishiring", minutes: 5 }] });
  // Uzun retsept: 30 qadam × 200 belgi
  await prisma.recipeIngredient.createMany({ data: [{ dishId: d.osh.id, groupId: null, position: 0, name: "Guruch", amount: 600, unit: "g" }] });
  await prisma.recipeStep.createMany({ data: Array.from({ length: 30 }, (_, i) => ({ dishId: d.osh.id, groupId: null, position: i, text: `Qadam ${i + 1}: ` + "uzun matn ".repeat(20), minutes: null })) });

  const g = await groups.createGroup({ id: "1", name: "Dilnoza" }, "Karimovlar");
  const s = await groups.joinByCode({ id: "2", name: "Sardor" }, g.group.code);
  cook = toActor(g.member);
  member = toActor(s.member);
});
beforeEach(() => void (calls.length = 0));
after(async () => {
  bot.setBotApi(null);
  await prisma.$disconnect();
  db.cleanup();
});

describe("formatlar", () => {
  test("karta matni: nomi, vaqt, kishi, narx, ogohlantirish", () => {
    assert.equal(dishCardText({ name: "Mastava", cookTime: 60, servings: 4, priceLevel: 1 }), "🍽 Mastava\n⏱ 60 daq · 👥 4 kishi · 💰 Arzon");
    const t = dishCardText({ name: "Osh", cookTime: 120, servings: 4, priceLevel: 3, dislikedBy: ["Sardor"], wantedBy: ["Dilnoza"] });
    assert.ok(t.includes("💰 Qimmat") && t.includes("⚠️ Sardor yemaydi") && t.includes("🙋 Dilnoza xohlagan"));
  });
  test("callback_data 64 baytdan oshmaydi; ro'yxat tahlili", () => {
    const data = nextData(Array.from({ length: 40 }, (_, i) => 1000 + i));
    assert.ok(Buffer.byteLength(data) <= 64);
    assert.deepEqual(parseIdList("3.14.x.-5.7"), [3, 14, 7]);
  });
  test("retsept matni: qisqa — to'liq; uzun — qisqartiriladi", () => {
    const short = recipeText({ name: "Omlet", servings: 4, items: [{ name: "Tuxum", amount: 6, unit: "dona" }, { name: "Tuz", amount: null, unit: "ta'bga ko'ra" }], steps: [{ text: "Pishiring", minutes: 5 }] });
    assert.equal(short.truncated, false);
    assert.ok(short.text.includes("• Tuxum — 6 dona") && short.text.includes("• Tuz — ta'bga ko'ra") && short.text.includes("1. Pishiring (⏱ 5 daq)"));
    const long = recipeText({ name: "X", servings: 4, items: [], steps: Array.from({ length: 50 }, (_, i) => ({ text: "a".repeat(200), minutes: null })) });
    assert.equal(long.truncated, true);
    assert.ok(long.text.length <= 3800 + 10);
  });
  test("bozorlik ko'rinishi: olinmaganlar tugma; hammasi olingan bo'lsa — bo'sh", () => {
    const v = shoppingView([{ key: "a", name: "Piyoz", amount: 3, unit: "dona", bought: false, boughtByName: null, ids: [4, 5] }, { key: "b", name: "Non", amount: 1, unit: "dona", bought: true, boughtByName: "S", ids: [6] }], null);
    assert.deepEqual(v.keyboard.inline_keyboard.flat().map((b) => [b.text, b.callback_data]), [["☐ Piyoz — 3 dona", "b:4.5"]]);
    assert.ok(shoppingView([], null).text.includes("bo'sh"));
  });
  test("buyruqlar ro'yxati set-webhook.mjs bilan bir xil", () => {
    const script = readFileSync(resolve(import.meta.dirname, "..", "scripts", "set-webhook.mjs"), "utf8");
    assert.deepEqual(cmds.BOT_COMMANDS.map((c) => c.command), ["start", "ovqat", "bugun", "bozorlik", "qidir"]);
    for (const c of cmds.BOT_COMMANDS) assert.ok(script.includes(`command: "${c.command}"`) && script.includes(c.description.replace(/'/g, "'")), c.command);
  });
});

describe("oilasiz foydalanuvchi", () => {
  test("hamma buyruq: «Avval ilovada oila yarating» + Ochish tugmasi", async () => {
    for (const cmd of ["/ovqat", "/bugun", "/bozorlik", "/qidir guruch"]) {
      calls.length = 0;
      await say(777, cmd);
      assert.ok(texts()[0].includes("Avval ilovada oila yarating"), cmd);
      assert.deepEqual(buttons(last("sendMessage"))[0], { text: "🍽 Ochish", web_app: { url: "https://example.com" } });
    }
    calls.length = 0;
    await press(777, `r:${d.omlet.id}`);
    assert.equal(last("answerCallbackQuery").payload.show_alert, true);
    assert.equal(calls.some((c) => c.method === "sendMessage"), false);
  });
  test("guruh chatida va oddiy matnga javob bermaydi; @bot nomi bilan yozilgan buyruq ishlaydi", async () => {
    await handler.handleUpdate({ message: { text: "/ovqat", chat: { id: -100, type: "supergroup" }, from: { id: 1 } } });
    await say(1, "salom");
    assert.equal(calls.length, 0);
    await say(1, "/ovqat@ovqat_bot");
    assert.equal(calls.filter((c) => c.method === "sendMessage").length, 1);
  });
});

describe("/ovqat", () => {
  test("oshpazga karta: 📖 Retsept, 🔄 Boshqasi, ✅ Rejaga; a'zoga — ✅ yo'q", async () => {
    await say(1, "/ovqat");
    const card = last("sendMessage");
    assert.ok(/^🍽 .+\n⏱ \d+ daq · 👥 4 kishi · 💰 (Arzon|O'rtacha|Qimmat)/.test(card.payload.text), card.payload.text);
    assert.deepEqual(buttons(card).map((b) => b.text), ["📖 Retsept", "🔄 Boshqasi", "✅ Rejaga"]);
    calls.length = 0;
    await say(2, "/ovqat");
    assert.deepEqual(buttons(last("sendMessage")).map((b) => b.text), ["📖 Retsept", "🔄 Boshqasi"]);
  });

  test("oila og'irliklari: yemaydigan a'zo ogohlantiriladi; yarmidan ko'pi yemasa umuman chiqmaydi", async () => {
    await dishesSvc.setPref(member, d.lagmon.id, { isHidden: true });
    await press(1, `c:${d.lagmon.id}`);
    assert.ok(last("editMessageText").payload.text.includes("⚠️ Sardor yemaydi"));
    // Ikkala a'zo ham yemasa (2 / 2 > yarmi) — hech qachon chiqmaydi
    await dishesSvc.setPref(cook, d.lagmon.id, { isHidden: true });
    for (let i = 0; i < 40; i++) {
      calls.length = 0;
      await say(1, "/ovqat");
      assert.ok(!last("sendMessage").payload.text.includes("Lag'mon"));
    }
    await dishesSvc.setPref(cook, d.lagmon.id, { isHidden: false });
    await dishesSvc.setPref(member, d.lagmon.id, { isHidden: false });
  });

  test("🔄 Boshqasi shu xabarni tahrirlaydi va ko'rsatilganlarni takrorlamaydi", async () => {
    const shown: number[] = [];
    let data = `n:${d.osh.id}.${d.omlet.id}`;
    shown.push(d.osh.id, d.omlet.id);
    calls.length = 0;
    await press(1, data, 11);
    const e1 = last("editMessageText");
    assert.equal(e1.payload.message_id, 11);
    assert.ok(!/Osh \(palov\)|Omlet/.test(e1.payload.text), "ko'rsatilganlar qayta chiqmadi");
    const next = buttons(e1).find((b) => b.callback_data?.startsWith("n:"))!.callback_data!;
    assert.ok(next.startsWith(data) || parseIdList(next.slice(2)).length > 2, "tugma yangi ovqatni ham eslab qoladi");
    assert.equal(calls.some((c) => c.method === "sendMessage"), false, "yangi xabar yuborilmadi");
    // Hammasi ko'rsatilgach ham javob beradi (qaytadan aylanadi)
    calls.length = 0;
    await press(1, `n:${[d.osh.id, d.omlet.id, d.mastava.id, d.lagmon.id].join(".")}`, 12);
    assert.ok(calls.some((c) => c.method === "editMessageText"));
  });

  test("📖 Retsept: qisqasi to'liq, uzuni qisqartirilib «To'liq» tugmasi bilan", async () => {
    await press(1, `r:${d.omlet.id}`);
    const msg = last("sendMessage");
    assert.ok(msg.payload.text.includes("Masalliqlar:") && msg.payload.text.includes("Tayyorlash:") && msg.payload.text.includes("• Tuxum — 6 dona"));
    assert.equal(msg.payload.reply_markup, undefined, "qisqa retseptda To'liq tugmasi yo'q");
    calls.length = 0;
    await press(2, `r:${d.osh.id}`); // a'zo ham ko'ra oladi
    const long = last("sendMessage");
    assert.ok(long.payload.text.length <= 4096);
    assert.ok(long.payload.text.endsWith("…"));
    assert.deepEqual(buttons(long)[0], { text: "📲 To'liq (Mini App)", web_app: { url: `https://example.com/retsept/${d.osh.id}` } });
  });

  test("✅ Rejaga: oshpaz mahal tanlaydi va reja yaratiladi; a'zoda ishlamaydi", async () => {
    await press(1, `p:${d.mastava.id}`, 21);
    const ask = last("editMessageText");
    assert.deepEqual(buttons(ask).map((b) => b.callback_data), [`m:${d.mastava.id}:nonushta`, `m:${d.mastava.id}:tushlik`, `m:${d.mastava.id}:kechki`, `c:${d.mastava.id}`]);
    calls.length = 0;
    await press(1, `m:${d.mastava.id}:kechki`, 21);
    const plan = await prisma.plan.findFirstOrThrow({ where: { groupId: cook.groupId, date: today, meal: "kechki" } });
    assert.equal(plan.dishName, "Mastava");
    assert.equal(plan.cookId, cook.memberId);
    assert.ok(last("editMessageText").payload.text.startsWith("✅ Rejaga qo'shildi\n🍽 Bugun kechki ovqat: Mastava"));

    calls.length = 0;
    await press(2, `p:${d.omlet.id}`);
    assert.equal(last("answerCallbackQuery").payload.show_alert, true);
    assert.equal(calls.some((c) => c.method === "editMessageText"), false);
    await press(2, `m:${d.omlet.id}:tushlik`);
    assert.equal(await prisma.plan.count({ where: { groupId: cook.groupId, meal: "tushlik", date: today } }), 0, "a'zo callback'ni qo'lda yuborsa ham reja yaratilmaydi");
    await press(1, `m:${d.omlet.id}:yarim-kecha`);
    assert.equal(last("answerCallbackQuery").payload.show_alert, true, "noto'g'ri mahal rad etiladi");
  });
});

describe("/bugun", () => {
  test("reja bo'lsa har biri ovoz tugmalari bilan; ovoz ilovaga yoziladi", async () => {
    await say(2, "/bugun");
    const msg = last("sendMessage");
    assert.ok(msg.payload.text.startsWith("🍽 Kechki ovqat · ") && msg.payload.text.includes("🍛 Taom: Mastava"));
    const [up, down] = buttons(msg);
    assert.deepEqual([up.text, down.text], ["👍 0", "👎 0"]);
    calls.length = 0;
    await press(2, up.callback_data!);
    assert.equal(last("editMessageReplyMarkup").payload.reply_markup.inline_keyboard[0][0].text, "👍 1");
    const plan = await prisma.plan.findFirstOrThrow({ where: { groupId: cook.groupId, meal: "kechki", date: today } });
    await plans.markReady(cook, plan.id);
    calls.length = 0;
    await say(1, "/bugun");
    assert.ok(last("sendMessage").payload.text.endsWith("✅ Tayyor"));
  });
  test("reja bo'lmasa — xabar va Ochish tugmasi", async () => {
    await prisma.plan.deleteMany({});
    await say(1, "/bugun");
    assert.ok(texts()[0].includes("hali reja belgilanmagan"));
    assert.equal(buttons(last("sendMessage"))[0].text, "🍽 Ochish");
  });
});

describe("/bozorlik", () => {
  test("olinmaganlar tugma; bosilsa «olindi» (kim olgani bilan), ro'yxat yangilanadi va uyga qo'shiladi", async () => {
    await shopping.addShoppingManual(cook, { name: "Mol go'shti", amount: 500, unit: "g" });
    await shopping.addShoppingManual(cook, { name: "Piyoz", amount: 3, unit: "dona" });
    await say(2, "/bozorlik");
    const msg = last("sendMessage");
    assert.ok(msg.payload.text.includes("2 ta qoldi"));
    const btns = buttons(msg);
    assert.deepEqual(btns.map((b) => b.text).sort(), ["☐ Mol go'shti — 500 g", "☐ Piyoz — 3 dona"]);
    calls.length = 0;
    await press(2, btns.find((b) => b.text.includes("Mol"))!.callback_data!, 31);
    assert.equal(last("answerCallbackQuery").payload.text, "Olindi ✅");
    const edited = last("editMessageText");
    assert.equal(edited.payload.message_id, 31);
    assert.deepEqual(buttons(edited).map((b) => b.text), ["☐ Piyoz — 3 dona"]);
    const row = await prisma.shoppingItem.findFirstOrThrow({ where: { name: "Mol go'shti" }, include: { boughtBy: true } });
    assert.equal(row.bought, true);
    assert.equal(row.boughtBy?.name, "Sardor");
    const tags = await prisma.ingredient.findMany({ where: { id: { in: await pantry.getPantry(cook) } } });
    assert.deepEqual(tags.map((t) => t.name), ["go'sht"], "mos teg uydagi ro'yxatga qo'shildi");
  });
  test("boshqa oila ro'yxatidagi qatorni bosib bo'lmaydi; hammasi olingach «bo'sh»", async () => {
    const other = await groups.createGroup({ id: "50", name: "Begona" }, "Boshqa");
    const otherActor = toActor(other.member);
    await shopping.addShoppingManual(otherActor, { name: "Sir", amount: 1, unit: "dona" });
    const foreign = await prisma.shoppingItem.findFirstOrThrow({ where: { name: "Sir" } });
    await press(2, `b:${foreign.id}`);
    assert.equal((await prisma.shoppingItem.findUniqueOrThrow({ where: { id: foreign.id } })).bought, false);
    const mine = await prisma.shoppingItem.findFirstOrThrow({ where: { name: "Piyoz", groupId: cook.groupId } });
    calls.length = 0;
    await press(1, `b:${mine.id}`);
    assert.ok(last("editMessageText").payload.text.includes("bo'sh"));
    await groups.leaveGroup(otherActor);
  });
});

describe("/qidir", () => {
  test("nom va masalliq bo'yicha, 5 tagacha, har biri retsept tugmasi bilan", async () => {
    await say(1, "/qidir");
    assert.ok(texts()[0].includes("/qidir guruch"), "so'zsiz — yo'riqnoma");
    calls.length = 0;
    await say(1, "/qidir omlet");
    let m = last("sendMessage");
    assert.ok(m.payload.text.includes("1. Omlet"));
    assert.deepEqual(buttons(m).map((b) => [b.text, b.callback_data]), [["📖 Omlet", `r:${d.omlet.id}`]]);
    calls.length = 0;
    await say(1, "/qidir guruch");
    m = last("sendMessage");
    assert.deepEqual(buttons(m).map((b) => b.text).sort(), ["📖 Mastava", "📖 Osh (palov)"], "masalliq (teg) bo'yicha topildi");
    calls.length = 0;
    await say(1, "/qidir GO'SHT");
    assert.equal(buttons(last("sendMessage")).length, 3, "katta-kichik harf farqsiz");
    calls.length = 0;
    await say(1, "/qidir nomalum-ovqat");
    assert.ok(texts()[0].includes("hech narsa topilmadi"));
  });
  test("5 tadan ko'p natija qirqiladi", async () => {
    for (let i = 0; i < 8; i++) await prisma.dish.create({ data: { name: `Sinov ${i}`, category: "salat", cookTime: 5, forLunch: true } });
    await say(1, "/qidir sinov");
    assert.equal(buttons(last("sendMessage")).length, 5);
  });
  test("a'zo ham qidira oladi va retsept ko'ra oladi", async () => {
    await say(2, "/qidir omlet");
    calls.length = 0;
    await press(2, `r:${d.omlet.id}`);
    assert.ok(last("sendMessage").payload.text.includes("Omlet"));
  });
});