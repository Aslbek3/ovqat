// Ishlab turgan serverga qarshi API smoke test (haqiqiy HTTP + haqiqiy initData imzosi). O'zi yaratgan narsalarni tozalaydi.
//   npm run test:api     (server ishlab turishi va .env da BOT_TOKEN, WEBHOOK_SECRET bo'lishi kerak)
import { createHmac } from "node:crypto";

const B = process.env.BASE ?? "http://127.0.0.1:3070";
const TOKEN = process.env.BOT_TOKEN;
const SECRET = process.env.WEBHOOK_SECRET;
if (!TOKEN || !SECRET) {
  console.error("BOT_TOKEN va WEBHOOK_SECRET kerak (node --env-file=.env)");
  process.exit(2);
}
if (process.env.SUPERADMIN_TELEGRAM_ID && ["810001", "810002", "810003"].includes(process.env.SUPERADMIN_TELEGRAM_ID)) {
  console.error("Test foydalanuvchilari SUPERADMIN bilan to'qnashadi");
  process.exit(2);
}

let failed = 0;
const ok = (cond, msg) => {
  if (!cond) failed++;
  console.log(cond ? "✓" : "✗", msg);
};

function initData(userId, name, { authDate = Math.floor(Date.now() / 1000), token = TOKEN } = {}) {
  const p = new URLSearchParams();
  p.set("auth_date", String(authDate));
  p.set("user", JSON.stringify({ id: userId, first_name: name }));
  const dcs = [...p.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join("\n");
  p.set("hash", createHmac("sha256", createHmac("sha256", "WebAppData").update(token).digest()).update(dcs).digest("hex"));
  return p.toString();
}

const as = (userId, name) => async (path, method = "GET", body) => {
  const r = await fetch(B + path, {
    method,
    headers: { "X-Telegram-Init-Data": initData(userId, name), ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, data: await r.json().catch(() => null) };
};
const dilnoza = as(810001, "Dilnoza");
const sardor = as(810002, "Sardor");
const outsider = as(810003, "Begona");
const today = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);

for (let i = 0; i < 40; i++) {
  try {
    await fetch(B);
    break;
  } catch {
    await new Promise((r) => setTimeout(r, 500));
  }
}

try {
  // --- Avtorizatsiya ---
  const noAuth = await fetch(`${B}/api/me`);
  ok(noAuth.status === 401, "initData'siz /api/me → 401");
  const fake = await fetch(`${B}/api/me`, { headers: { "X-Telegram-Init-Data": initData(1, "X", { token: "1:fake" }) } });
  ok(fake.status === 401, "boshqa token bilan imzolangan initData → 401");
  const old = await fetch(`${B}/api/me`, { headers: { "X-Telegram-Init-Data": initData(1, "X", { authDate: Math.floor(Date.now() / 1000) - 90000 }) } });
  ok(old.status === 401, "24 soatdan eski initData → 401");
  const devHeader = await fetch(`${B}/api/dishes`, { headers: { "X-Dev-User": "810001|Hacker" } });
  ok(devHeader.status === 401, "production'da soxta dev sarlavhasi ishlamaydi → 401");
  for (const p of ["/api/dishes", "/api/plans", "/api/shopping", "/api/history", "/api/wishes", "/api/stats", "/api/group", "/api/ingredients"]) {
    const r = await fetch(B + p);
    if (r.status !== 401) ok(false, `${p} ochiq turibdi (${r.status})`);
  }
  ok(true, "barcha API'lar initData'siz yopiq");
  ok((await fetch(`${B}/api/config`)).status === 404, "ochiq /api/config endi yo'q (bot nomi build vaqtida kiritiladi)");
  const robots = await (await fetch(`${B}/robots.txt`)).text();
  ok(/Disallow:\s*\//.test(robots), "robots.txt: Disallow: /");
  const home = await (await fetch(B)).text();
  ok(/<meta name="robots" content="noindex/.test(home), "sahifada noindex meta teg bor");

  // --- Oila ---
  ok((await dilnoza("/api/me")).data.group === null, "yangi foydalanuvchining oilasi yo'q");
  ok((await dilnoza("/api/dishes")).status === 403, "oilasiz foydalanuvchi ma'lumotga kira olmaydi → 403");
  const created = await dilnoza("/api/groups", "POST", { name: "Smoke oilasi" });
  ok(created.status === 201 && /^[A-HJ-NP-Z2-9]{6}$/.test(created.data.code), `oila yaratildi, kod: ${created.data.code}`);
  const code = created.data.code;
  ok((await sardor("/api/groups/join?code=" + code)).data.name === "Smoke oilasi", "taklif ko'rinishi: oila nomi");
  ok((await sardor("/api/groups/join", "POST", { code: "ABC0EF" })).status === 400, "noto'g'ri kod → 400");
  ok((await sardor("/api/groups/join", "POST", { code })).status === 200, "kod bilan qo'shildi");
  const me = (await sardor("/api/me")).data;
  ok(me.me.role === "azo" && me.group.name === "Smoke oilasi", "yangi a'zo — «a'zo» roli");
  ok((await dilnoza("/api/me")).data.me.role === "oshpaz" && (await dilnoza("/api/me")).data.me.isOwner, "yaratuvchi — owner va oshpaz");

  // --- Rol ruxsatlari ---
  const dishes = (await sardor("/api/dishes")).data;
  ok(dishes.length >= 80, `katalog ko'rinadi: ${dishes.length} ta`);
  const dish = dishes.find((d) => d.name === "Mastava");
  ok((await sardor("/api/plans", "POST", { date: today, meal: "kechki", dishId: dish.id })).status === 403, "a'zo reja belgilay olmaydi → 403");
  ok((await sardor("/api/pick", "POST", {})).status === 403, "a'zo random ishlata olmaydi → 403");
  ok((await sardor("/api/shopping", "POST", { name: "Non", amount: 1, unit: "dona" })).status === 403, "a'zo bozorlikka qo'sha olmaydi → 403");
  ok((await sardor(`/api/recipes/${dish.id}`, "PUT", { servings: 4, items: [], steps: [{ text: "x" }] })).status === 403, "a'zo retsept tahrirlay olmaydi → 403");
  ok((await sardor("/api/menu/generate", "POST", { meal: "kechki" })).status === 403, "a'zo haftalik menyu yarata olmaydi → 403");
  ok((await sardor("/api/dishes?scope=catalog")).status === 403, "katalog faqat superadmin'ga → 403");
  ok((await sardor("/api/group", "PATCH", { regenerateCode: true })).status === 403, "kodni faqat owner yangilaydi → 403");

  // --- Reja, ovoz, bozorlik, tayyor ---
  const picked = (await dilnoza("/api/pick", "POST", { meals: ["kechki"] })).data;
  ok(picked.dish && Array.isArray(picked.dish.dislikedBy), `oshpaz random ishlatdi: ${picked.dish?.name}`);
  const planned = await dilnoza("/api/plans", "POST", { date: today, meal: "kechki", dishId: dish.id, people: 4 });
  ok(planned.status === 201 && planned.data.kind === "new", "oshpaz rejani belgiladi");
  const planId = planned.data.plan.id;
  const sPlans = (await sardor(`/api/plans?from=${today}&to=${today}`)).data;
  ok(sPlans.length === 1 && sPlans[0].cookName === "Dilnoza", "a'zo rejani va pishiruvchini ko'radi");
  ok((await sardor(`/api/plans/${planId}/vote`, "POST", { value: 1 })).data.up[0]?.name === "Sardor", "a'zo 👍 bosdi — ismi ko'rinadi");
  ok((await dilnoza(`/api/plans/${planId}/vote`, "POST", { value: -1 })).data.down[0]?.name === "Dilnoza", "oshpaz 👎 bosdi");
  const shop = (await sardor("/api/shopping")).data;
  ok(shop.length > 3 && !shop.some((i) => /^suv$/i.test(i.name)), `bozorlik rejadan to'ldirildi (${shop.length} ta, suvsiz)`);
  const bought = (await sardor("/api/shopping", "PATCH", { ids: shop[0].ids, bought: true })).data;
  ok(bought.find((i) => i.bought)?.boughtByName === "Sardor", "«Olindi — Sardor»");
  ok((await dilnoza("/api/shopping", "POST", { name: "Non", amount: 2, unit: "dona" })).status === 201, "oshpaz qo'lda qo'shdi");
  ok((await sardor("/api/wishes", "POST", { dishId: dishes.find((d) => d.name === "Osh (palov)").id })).data[0]?.members[0].name === "Sardor", "«Men buni xohlayman»");
  ok((await sardor(`/api/plans/${planId}/ready`, "POST")).status === 403, "a'zo «Ovqat tayyor» bosa olmaydi → 403");
  ok((await dilnoza(`/api/plans/${planId}/ready`, "POST")).data.status === "tayyor", "oshpaz «Ovqat tayyor» bosdi");
  const hist = (await sardor("/api/history")).data;
  ok(hist.length === 1 && hist[0].cookName === "Dilnoza", "tarixga yozildi (pishiruvchi bilan)");
  ok((await sardor(`/api/history/${hist[0].id}`, "DELETE")).status === 403, "a'zo tarixni o'chira olmaydi → 403");
  ok((await dilnoza("/api/stats")).data.total === 1, "oylik statistika");

  // --- Retsept override ---
  const base = (await dilnoza(`/api/recipes/${dish.id}`)).data;
  const ov = await dilnoza(`/api/recipes/${dish.id}`, "PUT", { servings: 2, items: [{ name: "Un", amount: 100, unit: "g" }], steps: [{ text: "Bizning usul" }] });
  ok(ov.data.isOverride && ov.data.steps[0].text === "Bizning usul", "retsept override yaratildi");
  ok(!(await sardor(`/api/recipes/${dish.id}`)).data === false && (await sardor(`/api/recipes/${dish.id}`)).data.isOverride, "oila a'zosi override'ni ko'radi");
  const back = (await dilnoza(`/api/recipes/${dish.id}`, "DELETE")).data;
  ok(!back.isOverride && back.steps.length === base.steps.length, "asl retseptga qaytarildi");

  // --- Narx darajasi va uydagi mahsulotlar ---
  ok(dishes.every((d) => [1, 2, 3].includes(d.priceLevel) && d.servings > 0), "har taomda narx darajasi va kishi soni bor");
  ok(dishes.filter((d) => d.priceLevel === 1).length >= 20, "arzon taomlar bor");
  const cheap = (await dilnoza("/api/pick", "POST", { cheap: true })).data.dish;
  ok(cheap?.priceLevel === 1, `💰 Arzon filtri: ${cheap?.name}`);
  const ingredients = (await dilnoza("/api/ingredients")).data;
  const gosht = ingredients.find((i) => i.name === "go'sht").id;
  ok((await sardor("/api/pantry", "PUT", { ids: [gosht] })).status === 403, "a'zo uydagi ro'yxatni o'zgartira olmaydi → 403");
  ok((await dilnoza("/api/pantry", "PUT", { ids: [gosht] })).data[0] === gosht, "oshpaz uydagi ro'yxatni saqladi");
  ok((await sardor("/api/pantry")).data[0] === gosht, "a'zo ro'yxatni ko'radi");
  const shop2 = (await dilnoza("/api/shopping", "POST", { name: "Guruch", amount: 500, unit: "g" })).data;
  await sardor("/api/shopping", "PATCH", { ids: shop2.find((i) => i.name === "Guruch").ids, bought: true });
  ok((await dilnoza("/api/pantry")).data.length === 2, "«Olindi» — guruch uydagi ro'yxatga avtomatik qo'shildi");
  ok((await dilnoza("/api/pantry/consume", "POST", { dishId: dish.id })).data.removed >= 1, "ovqat masalliqlari ro'yxatdan olib tashlandi");

  // --- Boshqa oila ichkarini ko'ra olmaydi ---
  ok((await outsider("/api/plans")).status === 403, "boshqa foydalanuvchi oila rejasini ko'ra olmaydi → 403");
  const other = await outsider("/api/groups", "POST", { name: "Begonalar" });
  ok((await outsider(`/api/plans?from=${today}&to=${today}`)).data.length === 0, "boshqa oila rejalari bo'sh");
  ok((await outsider(`/api/plans/${planId}/vote`, "POST", { value: 1 })).status === 404, "boshqa oila rejasiga ovoz berib bo'lmaydi → 404");
  ok((await outsider("/api/history")).data.length === 0, "boshqa oila tarixi bo'sh");

  // --- Webhook ---
  const wh = (secret) => fetch(`${B}/api/telegram/webhook`, { method: "POST", headers: { "Content-Type": "application/json", ...(secret ? { "X-Telegram-Bot-Api-Secret-Token": secret } : {}) }, body: "{}" });
  ok((await wh(null)).status === 403, "webhook: kalitsiz → 403");
  ok((await wh("wrong")).status === 403, "webhook: noto'g'ri kalit → 403");
  ok((await wh(SECRET)).status === 200, "webhook: to'g'ri kalit → 200");

  // --- Oiladan chiqish ---
  ok((await outsider("/api/group", "DELETE")).data.deletedGroup === true, "yolg'iz owner chiqsa oila o'chdi");
  ok((await sardor("/api/group", "DELETE")).status === 200, "a'zo oiladan chiqdi");
} finally {
  // Tozalash: oilani yo'q qilamiz (a'zolar, reja, bozorlik, tarix cascade bilan o'chadi)
  await sardor("/api/group", "DELETE").catch(() => {});
  await outsider("/api/group", "DELETE").catch(() => {});
  await dilnoza("/api/group", "DELETE").catch(() => {});
  const left = await dilnoza("/api/me");
  ok(left.data?.group === null, "tozalandi: test oilalari o'chirildi");
}

console.log(failed ? `\n${failed} ta test yiqildi` : "\nHammasi o'tdi");
process.exit(failed ? 1 : 0);