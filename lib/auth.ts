// Telegram Mini App initData'ni serverda tekshirish (HMAC-SHA256, BOT_TOKEN bilan).
// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
import { createHmac, timingSafeEqual } from "node:crypto";
import { env, isDev } from "./env";

export const INIT_DATA_MAX_AGE_S = 24 * 60 * 60;
export const INIT_DATA_HEADER = "x-telegram-init-data";
export const DEV_USER_HEADER = "x-dev-user";

export type TgUser = { id: string; name: string; username?: string };

export type InitDataResult =
  | { ok: true; user: TgUser; startParam: string | null; authDate: number }
  | { ok: false; reason: "missing" | "format" | "hash" | "expired" | "user" };

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function safeEqualHex(a: string, b: string) {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}

export function verifyInitData(
  initData: string | null | undefined,
  botToken: string,
  nowMs = Date.now(),
  maxAgeS = INIT_DATA_MAX_AGE_S,
): InitDataResult {
  if (!initData || !botToken) return { ok: false, reason: "missing" };
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(initData);
  } catch {
    return { ok: false, reason: "format" };
  }
  const hash = params.get("hash");
  if (!hash || !/^[0-9a-f]{64}$/i.test(hash)) return { ok: false, reason: "format" };
  params.delete("hash");

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expected = createHmac("sha256", secret).update(dataCheckString).digest("hex");
  if (!safeEqualHex(expected, hash.toLowerCase())) return { ok: false, reason: "hash" };

  // Imzo to'g'ri — endi yangiligini tekshiramiz
  const authDate = Number(params.get("auth_date"));
  if (!Number.isFinite(authDate) || authDate <= 0) return { ok: false, reason: "format" };
  const ageS = nowMs / 1000 - authDate;
  if (ageS > maxAgeS || ageS < -300) return { ok: false, reason: "expired" };

  try {
    const u = JSON.parse(params.get("user") ?? "");
    if (!u || typeof u.id !== "number") return { ok: false, reason: "user" };
    const name = [u.first_name, u.last_name].filter(Boolean).join(" ").trim() || u.username || `ID ${u.id}`;
    return {
      ok: true,
      user: { id: String(u.id), name: name.slice(0, 60), username: u.username },
      startParam: params.get("start_param"),
      authDate,
    };
  } catch {
    return { ok: false, reason: "user" };
  }
}

/** So'rovdagi foydalanuvchini aniqlaydi yoki 401 tashlaydi */
export function authenticate(request: Request): TgUser {
  const init = request.headers.get(INIT_DATA_HEADER);
  if (init) {
    const res = verifyInitData(init, env.botToken);
    if (!res.ok) throw new HttpError(401, res.reason === "expired" ? "Seans eskirgan — ilovani qayta oching" : "Avtorizatsiya xatosi");
    return res.user;
  }
  // Faqat lokal development'da: "id|Ism" ko'rinishidagi soxta foydalanuvchi
  if (isDev()) {
    const raw = request.headers.get(DEV_USER_HEADER) ?? "1001|Dev Foydalanuvchi";
    const [id, ...rest] = raw.split("|");
    if (/^\d{1,15}$/.test(id)) return { id, name: rest.join("|") || `Dev ${id}` };
  }
  throw new HttpError(401, "Bu ilova Telegram ichida ishlaydi");
}
