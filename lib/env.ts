// Muhit o'zgaruvchilari. Har safar o'qiladi (testlarda almashtirish mumkin bo'lishi uchun).
export const env = {
  get botToken() {
    return process.env.BOT_TOKEN ?? "";
  },
  get botUsername() {
    return process.env.BOT_USERNAME ?? "";
  },
  get miniappShortName() {
    return process.env.MINIAPP_SHORT_NAME || "app";
  },
  get superadminId() {
    return (process.env.SUPERADMIN_TELEGRAM_ID ?? "").trim();
  },
  get webhookSecret() {
    return process.env.WEBHOOK_SECRET ?? "";
  },
  /** Mini App'ning HTTPS manzili (web_app tugmalari va webhook uchun) */
  get appUrl() {
    return (process.env.APP_URL ?? "").replace(/\/+$/, "");
  },
};

/** Faqat `next dev` da lokal test uchun soxta foydalanuvchiga ruxsat */
export const isDev = () => process.env.NODE_ENV === "development";

/** https://t.me/<bot>/<short>?startapp=<kod> */
export function inviteLink(code: string) {
  return `https://t.me/${env.botUsername}/${env.miniappShortName}?startapp=${encodeURIComponent(code)}`;
}

export function openAppLink() {
  return `https://t.me/${env.botUsername}/${env.miniappShortName}`;
}
