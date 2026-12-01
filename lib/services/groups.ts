// Oila (Group) va a'zolar (Member): yaratish, qo'shilish, rollar, chiqish.
import { randomInt } from "node:crypto";
import { prisma } from "../db";
import { HttpError, type TgUser } from "../auth";
import { assertCan, type Actor, type Role } from "../access";
import { env, inviteLink } from "../env";
import type { GroupDTO, MeDTO, NotifyMode } from "../types";

/** Chalkash belgilarsiz: 0/O va 1/I yo'q */
export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 6;

export function generateCode(pick: (n: number) => number = (n) => randomInt(n)): string {
  return Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[pick(CODE_ALPHABET.length)]).join("");
}

/** Foydalanuvchi kiritgan kodni tozalaydi; noto'g'ri bo'lsa null */
export function normalizeCode(raw: unknown): string | null {
  const c = String(raw ?? "").trim().toUpperCase().replace(/\s+/g, "");
  return /^[A-HJ-NP-Z2-9]{6}$/.test(c) ? c : null;
}

async function uniqueCode(): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const code = generateCode();
    if (!(await prisma.group.findUnique({ where: { code } }))) return code;
  }
  throw new HttpError(500, "Kod yaratib bo'lmadi, qayta urinib ko'ring");
}

const cleanName = (s: unknown, what: string) => {
  const n = String(s ?? "").trim().replace(/\s+/g, " ");
  if (n.length < 2 || n.length > 40) throw new HttpError(400, `${what} 2–40 belgi bo'lsin`);
  return n;
};

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

/**
 * 4-bosqichgacha bo'lgan yagona foydalanuvchining ❤️/🚫/✅ belgilari va tarixi —
 * SUPERADMIN birinchi oilani yaratganda o'sha oilaga o'tadi. Ma'lumot yo'qolmaydi.
 */
export async function transferLegacy(tx: Tx, groupId: number, memberId: number) {
  const dishes = await tx.dish.findMany({
    where: { groupId: null, OR: [{ legacyFavorite: true }, { legacyHidden: true }, { legacyVerified: true }] },
    select: { id: true, legacyFavorite: true, legacyHidden: true, legacyVerified: true },
  });
  for (const d of dishes) {
    if (d.legacyFavorite || d.legacyHidden)
      await tx.memberDishPref.create({
        data: { memberId, dishId: d.id, isHidden: d.legacyHidden, isFavorite: d.legacyFavorite && !d.legacyHidden },
      });
    if (d.legacyVerified) await tx.groupDishState.create({ data: { groupId, dishId: d.id, isVerified: true } });
  }
  if (dishes.length)
    await tx.dish.updateMany({
      where: { id: { in: dishes.map((d) => d.id) } },
      data: { legacyFavorite: false, legacyHidden: false, legacyVerified: false },
    });
  const history = await tx.history.updateMany({ where: { groupId: null }, data: { groupId } });
  return { prefs: dishes.length, history: history.count };
}

export async function createGroup(user: TgUser, name: unknown) {
  const clean = cleanName(name, "Oila nomi");
  if (await prisma.member.findFirst({ where: { telegramId: user.id } }))
    throw new HttpError(409, "Siz allaqachon oilaga a'zosiz");
  const code = await uniqueCode();
  const isSuper = env.superadminId !== "" && user.id === env.superadminId;
  return prisma.$transaction(async (tx) => {
    const group = await tx.group.create({ data: { name: clean, type: "oila", code } });
    const member = await tx.member.create({
      data: { groupId: group.id, telegramId: user.id, name: user.name, isOwner: true, role: "oshpaz" },
    });
    const migrated = isSuper ? await transferLegacy(tx, group.id, member.id) : null;
    return { group, member, migrated };
  });
}

export async function previewGroup(rawCode: unknown) {
  const code = normalizeCode(rawCode);
  if (!code) throw new HttpError(400, "Kod 6 ta belgidan iborat bo'lishi kerak");
  const group = await prisma.group.findUnique({ where: { code }, include: { _count: { select: { members: true } } } });
  if (!group) throw new HttpError(404, "Bunday kodli oila topilmadi");
  return { name: group.name, members: group._count.members, code };
}

export async function joinByCode(user: TgUser, rawCode: unknown) {
  const code = normalizeCode(rawCode);
  if (!code) throw new HttpError(400, "Kod 6 ta belgidan iborat bo'lishi kerak");
  const group = await prisma.group.findUnique({ where: { code } });
  if (!group) throw new HttpError(404, "Bunday kodli oila topilmadi");
  const existing = await prisma.member.findFirst({ where: { telegramId: user.id } });
  if (existing) {
    if (existing.groupId === group.id) return { group, member: existing, already: true };
    throw new HttpError(409, "Siz boshqa oilaga a'zosiz. Avval u yerdan chiqing");
  }
  const member = await prisma.member.create({
    data: { groupId: group.id, telegramId: user.id, name: user.name, role: "azo" },
  });
  return { group, member, already: false };
}

export async function getMe(user: TgUser, actor: Actor | null): Promise<MeDTO> {
  const isSuper = env.superadminId !== "" && user.id === env.superadminId;
  if (!actor) return { user: { id: user.id, name: user.name }, isSuper, group: null, me: null };
  const [group, member, memberCount] = await Promise.all([
    prisma.group.findUniqueOrThrow({ where: { id: actor.groupId } }),
    prisma.member.findUniqueOrThrow({ where: { id: actor.memberId } }),
    prisma.member.count({ where: { groupId: actor.groupId } }),
  ]);
  return {
    user: { id: user.id, name: user.name },
    isSuper,
    group: { id: group.id, name: group.name, code: group.code },
    me: {
      id: member.id,
      role: actor.role,
      isOwner: member.isOwner,
      notify: member.notify as NotifyMode,
      writeAccess: member.writeAccess,
      memberCount,
    },
  };
}

export async function getGroup(actor: Actor): Promise<GroupDTO> {
  const group = await prisma.group.findUniqueOrThrow({
    where: { id: actor.groupId },
    include: { members: { orderBy: { id: "asc" } } },
  });
  return {
    id: group.id,
    name: group.name,
    type: group.type,
    code: group.code,
    inviteLink: inviteLink(group.code),
    members: group.members.map((m) => ({
      id: m.id,
      name: m.name,
      role: m.role === "oshpaz" ? "oshpaz" : "azo",
      isOwner: m.isOwner,
      notify: m.notify as NotifyMode,
      isMe: m.id === actor.memberId,
    })),
  };
}

export async function renameGroup(actor: Actor, name: unknown) {
  assertCan(actor, "members.manage");
  await prisma.group.update({ where: { id: actor.groupId }, data: { name: cleanName(name, "Oila nomi") } });
}

export async function regenerateCode(actor: Actor) {
  assertCan(actor, "members.manage");
  const code = await uniqueCode();
  await prisma.group.update({ where: { id: actor.groupId }, data: { code } });
  return code;
}

async function targetMember(actor: Actor, memberId: number) {
  const m = await prisma.member.findFirst({ where: { id: memberId, groupId: actor.groupId } });
  if (!m) throw new HttpError(404, "A'zo topilmadi");
  return m;
}

export async function setMemberRole(actor: Actor, memberId: number, role: unknown) {
  assertCan(actor, "members.manage");
  if (role !== "oshpaz" && role !== "azo") throw new HttpError(400, "Rol noto'g'ri");
  const target = await targetMember(actor, memberId);
  const otherCooks = await prisma.member.count({ where: { groupId: actor.groupId, role: "oshpaz", id: { not: target.id } } });
  if (role === "azo" && otherCooks === 0) throw new HttpError(400, "Oilada kamida bitta oshpaz bo'lishi kerak");
  await prisma.member.update({ where: { id: target.id }, data: { role: role as Role } });
}

export async function kickMember(actor: Actor, memberId: number) {
  assertCan(actor, "members.manage");
  const target = await targetMember(actor, memberId);
  if (target.id === actor.memberId) throw new HttpError(400, "O'zingizni chiqara olmaysiz — «Oiladan chiqish» tugmasidan foydalaning");
  await prisma.member.delete({ where: { id: target.id } });
  return target;
}

/**
 * A'zo oiladan o'zi chiqadi. Owner chiqsa — egalik boshqa oshpazga (bo'lmasa eng eski a'zoga) o'tadi.
 * Oilada yolg'iz owner qolgan bo'lsa — oila butunlay o'chadi.
 */
export async function leaveGroup(actor: Actor) {
  return prisma.$transaction(async (tx) => {
    if (actor.isOwner) {
      const others = await tx.member.findMany({ where: { groupId: actor.groupId, id: { not: actor.memberId } }, orderBy: { id: "asc" } });
      if (others.length === 0) {
        await tx.group.delete({ where: { id: actor.groupId } });
        return { deletedGroup: true, newOwnerId: null as number | null };
      }
      const successor = others.find((m) => m.role === "oshpaz") ?? others[0];
      await tx.member.update({ where: { id: successor.id }, data: { isOwner: true, role: "oshpaz" } });
      await tx.member.delete({ where: { id: actor.memberId } });
      return { deletedGroup: false, newOwnerId: successor.id };
    }
    await tx.member.delete({ where: { id: actor.memberId } });
    return { deletedGroup: false, newOwnerId: null as number | null };
  });
}

export async function setNotify(actor: Actor, mode: unknown) {
  if (mode !== "all" && mode !== "today" && mode !== "off") throw new HttpError(400, "Sozlama noto'g'ri");
  await prisma.member.update({ where: { id: actor.memberId }, data: { notify: mode } });
}

export async function setWriteAccess(actor: Actor, granted: unknown) {
  await prisma.member.update({ where: { id: actor.memberId }, data: { writeAccess: granted === true } });
}
