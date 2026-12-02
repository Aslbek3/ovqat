"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Chip from "./Chip";
import { useApp } from "./AppProvider";
import { ListSkeleton } from "./Skeleton";
import { api } from "@/lib/client";
import { confirmDialog, hapticNotify, shareLink } from "@/lib/telegram";
import type { GroupDTO, NotifyMode } from "@/lib/types";

const NOTIFY: { key: NotifyMode; label: string; hint: string }[] = [
  { key: "all", label: "Hammasi", hint: "Reja, «tayyor», so'rovlar va yangi a'zolar" },
  { key: "today", label: "Faqat bugun", hint: "Faqat reja va «Ovqat tayyor»" },
  { key: "off", label: "O'chirilgan", hint: "Bot xabar yubormaydi" },
];

export default function FamilyView() {
  const { me, isOwner, isCook, refresh } = useApp();
  const [group, setGroup] = useState<GroupDTO | null>(null);
  const [error, setError] = useState("");
  const [notify, setNotifyState] = useState<NotifyMode>(me.me!.notify);
  const [copied, setCopied] = useState<"ok" | "fail" | null>(null);

  const load = useCallback(() => api<GroupDTO>("/api/group").then(setGroup).catch((e: Error) => setError(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);

  const act = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      await load();
      await refresh();
    } catch (e) {
      setError((e as Error).message);
      hapticNotify("error");
    }
  };

  const leave = async () => {
    const lastOne = group?.members.length === 1;
    const msg = lastOne ? "Siz oilada yolg'izsiz — chiqsangiz oila butunlay o'chadi. Davom etasizmi?" : isOwner ? "Siz oila egasisiz — egalik boshqa oshpazga o'tadi. Chiqasizmi?" : "Oiladan chiqasizmi?";
    if (!(await confirmDialog(msg))) return;
    await act(() => api("/api/group", { method: "DELETE" }));
    location.href = "/";
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(group!.code);
      setCopied("ok");
      hapticNotify("success");
    } catch {
      setCopied("fail");
    }
    setTimeout(() => setCopied(null), 2000);
  };

  if (!group) return <div className="page">{error ? <p className="error">{error}</p> : <ListSkeleton rows={4} emoji={false} />}</div>;

  return (
    <div className="page">
      <header className="page-head">
        <h1>👨‍👩‍👧 {group.name}</h1>
        <p className="muted small">{group.members.length} a&apos;zo</p>
      </header>
      {error && <p className="error">{error}</p>}

      <section className="panel invite-card">
        <p className="label">Taklif</p>
        <div className="code-row">
          <span className="code-box" aria-label="Oila kodi">{group.code}</span>
          <button className="mini-btn" onClick={copy} aria-live="polite">{copied === "ok" ? "Nusxalandi ✓" : copied === "fail" ? "Nusxalab bo'lmadi" : "Nusxalash"}</button>
        </div>
        <button className="btn btn-primary btn-xl invite-btn" onClick={() => shareLink(group.inviteLink, `${group.name} oilasiga qo'shiling — Ovqat tanla`)}>
          📨 Taklif yuborish
        </button>
        {isOwner && (
          <button
            className="link-btn"
            onClick={async () => {
              if (await confirmDialog("Kod yangilansinmi? Eski kod va havola ishlamay qoladi.")) act(() => api("/api/group", { method: "PATCH", body: { regenerateCode: true } }));
            }}
          >
            🔄 Kodni yangilash
          </button>
        )}
      </section>

      <section className="group">
        <h2 className="group-title">A&apos;zolar</h2>
        <ul className="list">
          {group.members.map((m) => (
            <li key={m.id} className="member-row">
              <div className="row">
                <span className="row-emoji" aria-hidden>{m.role === "oshpaz" ? "👩‍🍳" : "🙂"}</span>
                <span className="row-main">
                  <span className="row-title">
                    {m.name}
                    {m.isMe && <span className="muted"> (siz)</span>}
                  </span>
                  <span className="muted small">
                    {m.isOwner ? "👑 Egasi · " : ""}
                    {m.role === "oshpaz" ? "Oshpaz" : "A'zo"}
                  </span>
                </span>
              </div>
              {isOwner && (
                <div className="member-tools">
                  <button
                    className="mini-btn"
                    onClick={async () => {
                      const toCook = m.role !== "oshpaz";
                      if (!toCook && !(await confirmDialog(m.isMe ? "Oshpazlikdan chiqsangiz, rejani o'zgartira olmaysiz. Davom etasizmi?" : `${m.name} oddiy a'zo bo'lib qoladi. Davom etasizmi?`))) return;
                      act(() => api(`/api/members/${m.id}`, { method: "PATCH", body: { role: toCook ? "oshpaz" : "azo" } }));
                    }}
                  >
                    {m.role === "oshpaz" ? "Oshpazlikdan olish" : "👩‍🍳 Oshpaz qilish"}
                  </button>
                  {!m.isMe && (
                    <button
                      className="mini-btn danger-btn"
                      onClick={async () => {
                        if (await confirmDialog(`${m.name} oiladan chiqarilsinmi?`)) act(() => api(`/api/members/${m.id}`, { method: "DELETE" }));
                      }}
                    >
                      Chiqarish
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="group">
        <h2 className="group-title">Bot xabarlari</h2>
        <div className="chips">
          {NOTIFY.map((n) => (
            <Chip
              key={n.key}
              active={notify === n.key}
              onClick={() => {
                setNotifyState(n.key);
                act(() => api("/api/me/settings", { method: "PATCH", body: { notify: n.key } }));
              }}
            >
              {n.label}
            </Chip>
          ))}
        </div>
        <p className="muted small">{NOTIFY.find((n) => n.key === notify)?.hint}</p>
        {me.me!.writeAccess === false && <p className="muted small">⚠️ Bot sizga yoza olmaydi: Telegram'da botni ishga tushiring (/start) yoki ruxsat bering.</p>}
      </section>

      {!isCook && (
        <section className="group">
          <h2 className="group-title">Bo&apos;limlar</h2>
          <ul className="list">
            {[
              { href: "/tarix", icon: "📜", t: "Tarix" },
              { href: "/ovqatlar", icon: "📋", t: "Ovqatlar" },
              { href: "/statistika", icon: "📊", t: "Statistika" },
            ].map((i) => (
              <li key={i.href}>
                <Link href={i.href} className="row row-btn hub-row">
                  <span className="row-emoji" aria-hidden>{i.icon}</span>
                  <span className="row-main row-title">{i.t}</span>
                  <span className="chev muted" aria-hidden>›</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {me.isSuper && (
        <Link href="/katalog" className="btn btn-secondary">
          🗂️ Asosiy katalog (superadmin)
        </Link>
      )}
      <div className="leave-zone">
        <button className="btn btn-danger" onClick={leave}>
          Oiladan chiqish
        </button>
      </div>
    </div>
  );
}