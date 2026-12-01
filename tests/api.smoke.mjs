// Ishlab turgan serverga qarshi API smoke test. O'zi yaratgan yozuvlarni oxirida tozalaydi.
//   BASE=http://127.0.0.1:3070 npm run test:api
const B = process.env.BASE ?? "http://127.0.0.1:3070";
let failed = 0;
const ok = (cond, msg) => {
  if (!cond) failed++;
  console.log(cond ? "✓" : "✗", msg);
};
const j = async (path, method = "GET", body) => {
  const r = await fetch(B + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, data: await r.json().catch(() => null) };
};

for (let i = 0; i < 40; i++) {
  try {
    await fetch(B);
    break;
  } catch {
    await new Promise((r) => setTimeout(r, 500));
  }
}

const createdHistory = [];
const createdDishes = [];
const historyBefore = (await j("/api/history")).data.map((h) => h.id);

try {
  for (const p of ["/", "/tarix", "/ovqatlar"]) {
    const r = await fetch(B + p);
    const html = await r.text();
    ok(r.status === 200 && html.includes("telegram-web-app.js"), `${p} → ${r.status}, Telegram skripti ulangan`);
  }

  const dishes = (await j("/api/dishes")).data;
  ok(dishes.length >= 80, `ovqatlar: ${dishes.length} ta`);
  ok(dishes.every((d) => typeof d.isFavorite === "boolean" && typeof d.isHidden === "boolean"), "isFavorite / isHidden maydonlari bor");
  const ings = (await j("/api/ingredients")).data;
  const id = (n) => ings.find((x) => x.name === n).id;

  // Mavsum bloklamaydi: qishda ham yozgi taom vaqti-vaqti bilan chiqadi
  const seasons = { hamma: 0, qish: 0, yoz: 0 };
  for (let i = 0; i < 400; i++) seasons[(await j("/api/pick", "POST", {})).data.dish.season]++;
  ok(seasons.yoz + seasons.qish > 0, `400 pick mavsumlari: ${JSON.stringify(seasons)}`);

  // Filtrlar + tez filtrlar
  const f = (await j("/api/pick", "POST", { meals: ["nonushta"], categories: ["xamirli"], maxTime: 30 })).data.dish;
  ok(f && f.category === "xamirli" && f.cookTime <= 30 && f.meals.includes("nonushta"), `filtr: ${f?.name}`);
  const meaty = (await j("/api/pick", "POST", { meat: "with" })).data.dish;
  ok(meaty.ingredients.some((i) => ["go'sht", "tovuq", "baliq", "kolbasa"].includes(i.name)), `🥩 go'shtli: ${meaty.name}`);

  // 1 ta yetishmaydigan masalliq
  const have = [id("un")];
  const full = (await j("/api/pick", "POST", { have, ignoreRecent: true })).data.dish;
  ok(full.missing.length === 0, `uyda faqat un → avval to'liq mosi: ${full.name}`);
  const part = (await j("/api/pick", "POST", { have, ignoreRecent: true, exclude: [full.id] })).data.dish;
  ok(
    part.missing.length === 1 && part.ingredients.length === 2,
    `keyin 1 ta yetishmaydigani: ${part.name} (yetishmaydi: ${part.missing[0]?.name})`,
  );

  // "Shuni qilaman" → bugungi tanlov → almashtirish → bekor qilish
  const first = (await j("/api/pick", "POST", { categories: ["salat"] })).data.dish;
  const h1 = await j("/api/history", "POST", { dishId: first.id });
  createdHistory.push(h1.data.id);
  ok(h1.status === 201 && h1.data.replaced === null, `tarixga yozildi: ${first.name}`);
  const today = (await j("/api/today")).data.entry;
  ok(today?.id === h1.data.id && today.dish?.name === first.name, `/api/today → ${today?.dishName}`);

  const second = (await j("/api/pick", "POST", { categories: ["suyuq"] })).data.dish;
  const h2 = await j("/api/history", "POST", { dishId: second.id, replaceId: h1.data.id });
  createdHistory.push(h2.data.id);
  ok(h2.data.replaced?.dishId === first.id, `o'zgartirish: ${first.name} → ${second.name}`);
  ok((await j("/api/today")).data.entry.id === h2.data.id, "bugungi tanlov yangilandi");

  // Bekor qilish: yangisini o'chirish, eskisini asl vaqti bilan tiklash
  await j(`/api/history/${h2.data.id}`, "DELETE");
  const restored = await j("/api/history", "POST", { dishId: first.id, cookedAt: h2.data.replaced.cookedAt });
  createdHistory.push(restored.data.id);
  const t2 = (await j("/api/today")).data.entry;
  ok(t2.dish?.name === first.name && t2.cookedAt === h2.data.replaced.cookedAt, "bekor qilish: eski tanlov asl vaqti bilan qaytdi");

  // 7 kunlik takrorlanmaslik: endi u chiqmasligi kerak
  let seenRecent = false;
  for (let i = 0; i < 60; i++) {
    const d = (await j("/api/pick", "POST", { categories: ["salat"] })).data.dish;
    if (d?.id === first.id) seenRecent = true;
  }
  ok(!seenRecent, `7 kun ichida qilingan "${first.name}" chiqmadi`);

  // Sessiyada takrorlanmaslik ("Boshqasi")
  const exclude = [];
  let dup = false;
  for (let i = 0; i < 8; i++) {
    const d = (await j("/api/pick", "POST", { categories: ["salat"], exclude })).data.dish;
    if (exclude.includes(d.id)) dup = true;
    exclude.push(d.id);
  }
  ok(!dup, "Boshqasi: 8 marta — takrorlanmadi");

  // ❤️ / 🚫 — vaqtinchalik test ovqatda
  const c = await j("/api/dishes", "POST", {
    name: "Test ovqat (smoke)",
    category: "salat",
    meals: ["kechki"],
    cookTime: 5,
    season: "hamma",
    ingredientIds: [id("bodring")],
    isFavorite: true,
  });
  createdDishes.push(c.data.id);
  ok(c.status === 201 && c.data.isFavorite === true, "yaratildi (❤️ bilan)");
  const hid = await j(`/api/dishes/${c.data.id}`, "PATCH", { isHidden: true });
  ok(hid.data.isHidden === true, "🚫 yashirildi");
  let hiddenSeen = false;
  for (let i = 0; i < 40; i++) {
    const d = (await j("/api/pick", "POST", { categories: ["salat"], meals: ["kechki"], ignoreRecent: true })).data.dish;
    if (d?.id === c.data.id) hiddenSeen = true;
  }
  ok(!hiddenSeen, "yashirilgan ovqat random'da chiqmadi");
  ok((await j(`/api/dishes/${c.data.id}`, "PATCH", {})).status === 400, "bo'sh PATCH → 400");

  // Retseptlar
  const mastava = dishes.find((d) => d.name === "Mastava");
  const rec = (await j(`/api/recipes/${mastava.id}`)).data;
  ok(rec.items.length > 3 && rec.steps.length >= 4 && rec.steps.length <= 10 && rec.servings === 4, `retsept: Mastava — ${rec.items.length} masalliq, ${rec.steps.length} qadam`);
  const page = await fetch(`${B}/retsept/${mastava.id}`);
  ok(page.status === 200, `/retsept/${mastava.id} → ${page.status}`);
  const original = {
    servings: rec.servings,
    items: rec.items.map(({ name, amount, unit }) => ({ name, amount, unit })),
    steps: rec.steps.map(({ text, minutes }) => ({ text, minutes })),
  };
  const edited = await j(`/api/recipes/${mastava.id}`, "PUT", {
    servings: 6,
    items: [...original.items].reverse(),
    steps: [...original.steps, { text: "Test qadam", minutes: 3 }],
  });
  ok(
    edited.status === 200 && edited.data.servings === 6 && edited.data.steps.at(-1).text === "Test qadam" && edited.data.items[0].name === original.items.at(-1).name,
    "retsept tahrirlandi (tartib, qadam qo'shish, porsiya)",
  );
  ok((await j(`/api/recipes/${mastava.id}`, "PUT", { servings: 4, items: [{ name: "Un", amount: "", unit: "g" }], steps: [] })).status === 400, "retsept validatsiyasi → 400");
  const restoredRec = await j(`/api/recipes/${mastava.id}`, "PUT", original);
  ok(restoredRec.data.steps.length === original.steps.length && restoredRec.data.servings === 4, "retsept asl holiga qaytdi");
  const ver = await j(`/api/dishes/${mastava.id}`, "PATCH", { isVerified: true });
  ok(ver.data.isVerified === true, "Tekshirildi ✅ belgilandi");
  await j(`/api/dishes/${mastava.id}`, "PATCH", { isVerified: false });
  ok((await j("/api/recipes/999999")).status === 404, "yo'q retsept → 404");

  // Validatsiya
  ok((await j("/api/dishes", "POST", { name: "X" })).status === 400, "validatsiya → 400");
  const dup2 = await j("/api/dishes", "POST", { name: "Osh (palov)", category: "quyuq", meals: ["tushlik"], cookTime: 60, season: "hamma" });
  ok(dup2.status === 409, `dublikat → 409 (${dup2.data.error})`);
  ok((await j("/api/history", "POST", { dishId: first.id, cookedAt: "2099-01-01" })).status === 400, "kelajak sanasi → 400");
} finally {
  // Tozalash
  for (const hid of createdHistory) await j(`/api/history/${hid}`, "DELETE");
  for (const did of createdDishes) await j(`/api/dishes/${did}`, "DELETE");
  // Test ovqat o'chirilganda uning tarix yozuvlari (dishId=null) qolishi mumkin
  const after = (await j("/api/history")).data.filter((h) => !historyBefore.includes(h.id));
  for (const h of after) await j(`/api/history/${h.id}`, "DELETE");
  const left = (await j("/api/history")).data.length;
  ok(left === historyBefore.length, `tozalandi: tarixda ${left} ta yozuv (oldin ${historyBefore.length})`);
}

console.log(failed ? `\n${failed} ta test yiqildi` : "\nHammasi o'tdi");
process.exit(failed ? 1 : 0);
