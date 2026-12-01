// Telegram webhook, menyu tugmasi va /start buyrug'ini o'rnatadi (idempotent — qayta ishga tushirsa bo'ladi).
//   node --env-file=.env scripts/set-webhook.mjs
const { BOT_TOKEN, WEBHOOK_SECRET, APP_URL } = process.env;

const fail = (msg) => {
  console.error(`✗ ${msg}`);
  process.exit(1);
};
if (!BOT_TOKEN) fail("BOT_TOKEN .env'da yo'q");
if (!WEBHOOK_SECRET) fail("WEBHOOK_SECRET .env'da yo'q");
if (!/^[A-Za-z0-9_-]{1,256}$/.test(WEBHOOK_SECRET)) fail("WEBHOOK_SECRET faqat A-Z a-z 0-9 _ - belgilaridan iborat bo'lsin (1–256)");
if (!APP_URL || !/^https:\/\/[^/\s]+/.test(APP_URL)) fail("APP_URL .env'da yo'q yoki https:// bilan boshlanmaydi (Telegram faqat HTTPS qabul qiladi)");

const base = APP_URL.replace(/\/+$/, "");
const api = async (method, payload = {}) => {
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => null);
  if (!data?.ok) fail(`${method}: ${data?.description ?? res.status}`);
  return data.result;
};

const me = await api("getMe");
console.log(`Bot: @${me.username}`);
if (process.env.BOT_USERNAME && process.env.BOT_USERNAME !== me.username)
  console.warn(`⚠ BOT_USERNAME (${process.env.BOT_USERNAME}) tokenga tegishli bot (@${me.username}) bilan mos emas`);

await api("setWebhook", {
  url: `${base}/api/telegram/webhook`,
  secret_token: WEBHOOK_SECRET,
  allowed_updates: ["message", "callback_query"],
});
console.log(`✓ Webhook: ${base}/api/telegram/webhook`);

await api("setChatMenuButton", { menu_button: { type: "web_app", text: "🍽 Ochish", web_app: { url: base } } });
console.log("✓ Menyu tugmasi: Mini App'ni ochadi");

// lib/bot-commands.ts dagi BOT_COMMANDS bilan bir xil
await api("setMyCommands", {
  commands: [
    { command: "start", description: "Ovqat tanla'ni ochish" },
    { command: "ovqat", description: "Bugun nima pishirsak? (random karta)" },
    { command: "bugun", description: "Bugungi rejalar va 👍/👎" },
    { command: "bozorlik", description: "Bozorlik ro'yxati" },
    { command: "qidir", description: "Ovqat qidirish: /qidir guruch" },
  ],
});
console.log("✓ Buyruqlar: /start /ovqat /bugun /bozorlik /qidir");

const info = await api("getWebhookInfo");
console.log(`Holat: ${info.url ? "o'rnatilgan" : "yo'q"}, kutilayotgan: ${info.pending_update_count}${info.last_error_message ? `, oxirgi xato: ${info.last_error_message}` : ""}`);