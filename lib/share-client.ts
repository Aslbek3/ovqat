"use client";
// Menyuni ulashish (klient). Tartib:
//  1) Telegram.WebApp.shareMessage (Bot API 8.0+) — server saqlagan tayyor xabar id'si bilan;
//  2) bo'lmasa yoki server xato qilsa — matnni nusxalaymiz va t.me/share/url oynasini ochamiz.
import { api } from "./client";
import { copyText, getTg, openTelegramLink } from "./telegram";

export type ShareResult = "shared" | "copied" | "link" | "cancelled" | "error";

type ShareTg = {
  shareMessage?: (id: string, cb?: (sent: boolean) => void) => void;
  onEvent(event: string, cb: (p?: unknown) => void): void;
  offEvent(event: string, cb: (p?: unknown) => void): void;
};

/** shareMessage -> Promise: callback(true) yoki shareMessageSent = "shared"; USER_DECLINED/callback(false) = "cancelled" */
function shareViaTelegram(id: string): Promise<ShareResult> {
  const tg = getTg() as unknown as (ShareTg & { isVersionAtLeast(v: string): boolean }) | null;
  if (!tg?.shareMessage || !tg.isVersionAtLeast("8.0")) return Promise.reject(new Error("unsupported"));
  return new Promise<ShareResult>((resolve, reject) => {
    let done = false;
    const finish = (r: ShareResult | Error) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      tg.offEvent("shareMessageSent", onSent);
      tg.offEvent("shareMessageFailed", onFailed);
      if (r instanceof Error) reject(r);
      else resolve(r);
    };
    const onSent = () => finish("shared");
    const onFailed = (p?: unknown) => {
      const err = (p as { error?: string } | undefined)?.error;
      finish(err === "USER_DECLINED" ? "cancelled" : new Error(err ?? "UNKNOWN_ERROR"));
    };
    const timer = setTimeout(() => finish("cancelled"), 5 * 60_000);
    tg.onEvent("shareMessageSent", onSent);
    tg.onEvent("shareMessageFailed", onFailed);
    try {
      tg.shareMessage!(id, (sent) => {
        if (sent) finish("shared");
        // false: shareMessageFailed hodisasi sababini beradi; uni kutamiz (bo'lmasa taymer)
        else setTimeout(() => finish("cancelled"), 300);
      });
    } catch (e) {
      finish(e instanceof Error ? e : new Error("shareMessage"));
    }
  });
}

function appLink(): string {
  const bot = process.env.NEXT_PUBLIC_BOT_USERNAME;
  return bot ? `https://t.me/${bot}` : typeof window !== "undefined" ? window.location.origin : "https://t.me";
}

/** Zaxira: matnni nusxalash + t.me/share/url oynasi */
async function fallback(textUrl: string): Promise<ShareResult> {
  const { text } = await api<{ text: string }>(textUrl);
  const copied = await copyText(text);
  try {
    openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(appLink())}&text=${encodeURIComponent(text)}`);
    return "link";
  } catch {
    return copied ? "copied" : "error";
  }
}

async function run(prepare: () => Promise<{ id: string }>, textUrl: string): Promise<ShareResult> {
  try {
    const tg = getTg() as unknown as { isVersionAtLeast(v: string): boolean; shareMessage?: unknown } | null;
    if (tg?.shareMessage && tg.isVersionAtLeast("8.0")) {
      const { id } = await prepare();
      return await shareViaTelegram(id);
    }
  } catch {
    // Telegram yo'li ishlamadi — zaxiraga o'tamiz
  }
  try {
    return await fallback(textUrl);
  } catch {
    return "error";
  }
}

export function sharePlan(planId: number): Promise<ShareResult> {
  return run(() => api<{ id: string }>("/api/share/plan", { method: "POST", body: { planId } }), `/api/share/text?planId=${planId}`);
}

export function shareWeek(opts: { from?: string; meal?: string }): Promise<ShareResult> {
  const q = new URLSearchParams();
  if (opts.from) q.set("week", opts.from);
  if (opts.meal) q.set("meal", opts.meal);
  return run(() => api<{ id: string }>("/api/share/week", { method: "POST", body: { from: opts.from, meal: opts.meal } }), `/api/share/text?${q}`);
}
