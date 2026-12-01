// Testlar uchun vaqtinchalik SQLite baza (haqiqiy migratsiyalar bilan) va yordamchilar.
// DIQQAT: lib/db import qilinishidan OLDIN chaqiring (before() ichida, keyin dynamic import).
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createHmac } from "node:crypto";

const ROOT = resolve(import.meta.dirname, "..", "..");

export function createTestDb() {
  const dir = mkdtempSync(join(tmpdir(), "ovqat-test-"));
  const url = `file:${join(dir, "test.db").replace(/\\/g, "/")}`;
  process.env.DATABASE_URL = url;
  execFileSync(process.execPath, [join(ROOT, "node_modules", "prisma", "build", "index.js"), "migrate", "deploy", "--schema", join(ROOT, "prisma", "schema.prisma")], {
    env: { ...process.env, DATABASE_URL: url, PRISMA_HIDE_UPDATE_MESSAGE: "1" },
    stdio: "pipe",
  });
  return { dir, url, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

/** Telegram initData'ni xuddi Telegram kabi imzolaydi (testlar uchun) */
export function signInitData(opts: { botToken: string; userId: number; firstName?: string; authDate?: number; startParam?: string; tamper?: boolean }) {
  const params = new URLSearchParams();
  params.set("auth_date", String(opts.authDate ?? Math.floor(Date.now() / 1000)));
  params.set("query_id", "AAHdF6IQAAAAAN0XohDhrOrc");
  params.set("user", JSON.stringify({ id: opts.userId, first_name: opts.firstName ?? "Test", last_name: "User", username: "test_user" }));
  if (opts.startParam) params.set("start_param", opts.startParam);
  const dcs = [...params.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(opts.botToken).digest();
  params.set("hash", createHmac("sha256", secret).update(dcs).digest("hex"));
  if (opts.tamper) params.set("user", JSON.stringify({ id: 999, first_name: "Hacker" }));
  return params.toString();
}

type MemberRow = { id: number; groupId: number; telegramId: string; name: string; role: string; isOwner: boolean };
export const toActor = (m: MemberRow, isSuper = false) => ({
  memberId: m.id,
  groupId: m.groupId,
  telegramId: m.telegramId,
  name: m.name,
  role: (m.role === "oshpaz" ? "oshpaz" : "azo") as "oshpaz" | "azo",
  isOwner: m.isOwner,
  isSuper,
});