import { connection } from "next/server";
import { env, isDev } from "@/lib/env";

/** Ochiq (autentifikatsiyasiz): faqat "Telegram ichida oching" sahifasi uchun bot nomi */
export async function GET() {
  await connection();
  return Response.json({ botUsername: env.botUsername, miniappShortName: env.miniappShortName, dev: isDev() });
}
