import { handleUpdate, secretOk } from "@/lib/bot-handler";

/** Telegram webhook. X-Telegram-Bot-Api-Secret-Token = WEBHOOK_SECRET bo'lmasa — 401 */
export async function POST(request: Request) {
  if (!secretOk(request.headers.get("x-telegram-bot-api-secret-token"))) return new Response("Forbidden", { status: 403 });
  try {
    await handleUpdate(await request.json());
  } catch (e) {
    // Telegram qayta-qayta yubormasligi uchun har doim 200 qaytaramiz
    console.error("[webhook]", e);
  }
  return Response.json({ ok: true });
}
