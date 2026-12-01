// API route yordamchilari: autentifikatsiya + a'zolik + xatolarni JSON'ga aylantirish
import { after, connection } from "next/server";
import { prisma } from "./db";
import { HttpError, authenticate, type TgUser } from "./auth";
import { env } from "./env";
import type { Actor } from "./access";

type Ctx = { params: Promise<Record<string, string>> };

function errorResponse(e: unknown) {
  if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
  console.error(e);
  return Response.json({ error: "Serverda xatolik yuz berdi" }, { status: 500 });
}

export async function actorFor(user: TgUser, groupHeader?: string | null): Promise<Actor | null> {
  const gid = Number(groupHeader);
  const member = await prisma.member.findFirst({
    where: { telegramId: user.id, ...(Number.isInteger(gid) && gid > 0 ? { groupId: gid } : {}) },
    orderBy: { id: "asc" },
  });
  if (!member) return null;
  return {
    memberId: member.id,
    groupId: member.groupId,
    telegramId: member.telegramId,
    name: member.name,
    role: member.role === "oshpaz" ? "oshpaz" : "azo",
    isOwner: member.isOwner,
    isSuper: env.superadminId !== "" && member.telegramId === env.superadminId,
  };
}

/** Faqat Telegram foydalanuvchisi kerak (hali oilasi bo'lmasligi mumkin) */
export function withUser(fn: (request: Request, user: TgUser, ctx: Ctx) => Promise<Response>) {
  return async (request: Request, ctx: Ctx): Promise<Response> => {
    // try/catch dan TASHQARIDA: prerender paytida connection() rad etadi va Next buni o'zi hal qiladi
    await connection();
    try {
      return await fn(request, authenticate(request), ctx);
    } catch (e) {
      return errorResponse(e);
    }
  };
}

/** Oila a'zosi kerak. Ruxsatlar servislar ichida tekshiriladi. */
export function withActor(fn: (request: Request, actor: Actor, ctx: Ctx) => Promise<Response>) {
  return withUser(async (request, user, ctx) => {
    const actor = await actorFor(user, request.headers.get("x-group-id"));
    if (!actor) throw new HttpError(403, "Avval oilaga qo'shiling");
    return fn(request, actor, ctx);
  });
}

export const idParam = async (ctx: Ctx, name = "id") => {
  const n = Number((await ctx.params)[name]);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, "Noto'g'ri identifikator");
  return n;
};

export async function body<T = Record<string, unknown>>(request: Request): Promise<T> {
  const b = await request.json().catch(() => null);
  if (!b || typeof b !== "object") throw new HttpError(400, "Noto'g'ri so'rov");
  return b as T;
}

/** Javobdan keyin bajariladigan ish (bot xabarlari) — xatosi javobga ta'sir qilmaydi */
export function background(task: () => Promise<unknown>) {
  const run = () => task().catch((e) => console.error("[background]", e));
  try {
    after(run);
  } catch {
    void run();
  }
}

export const ok = (data: unknown = { ok: true }, status = 200) => Response.json(data, { status });
