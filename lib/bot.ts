// Telegram Bot API klienti (alohida jarayonsiz — oddiy fetch). Testlarda setBotApi bilan almashtiriladi.
import { env } from "./env";

export type BotApi = (method: string, payload: Record<string, unknown>) => Promise<unknown>;

const realApi: BotApi = async (method, payload) => {
  const token = env.botToken;
  if (!token) throw new Error("BOT_TOKEN sozlanmagan");
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => null)) as { ok?: boolean; result?: unknown; description?: string } | null;
  if (!data?.ok) throw new Error(`Telegram ${method}: ${data?.description ?? res.status}`);
  return data.result;
};

let impl: BotApi = realApi;

/** Testlar uchun: soxta klient (null = haqiqiyga qaytish) */
export function setBotApi(fn: BotApi | null) {
  impl = fn ?? realApi;
}

export const callBot: BotApi = (method, payload) => impl(method, payload);
