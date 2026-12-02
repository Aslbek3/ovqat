"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Bell, ChartColumn, ChefHat, ChevronRight, ClipboardList, Copy, Check, Crown, FolderCog, RefreshCw, ScrollText, Send, TriangleAlert, UserRound, type LucideIcon } from "lucide-react";
import Chip from "./Chip";
import { Avatar } from "./ui";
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
  const [copied, setCopied] = useState(false);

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
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  if (!group) return <div className="page">{error ? <p className="ls-error">{error}</p> : <ListSkeleton rows={4} emoji={false} />}</div>;

  const SECTIONS: { href: string; icon: LucideIcon; t: string }[] = [
    { href: "/tarix", icon: ScrollText, t: "Tarix" },
    { href: "/ovqatlar", icon: ClipboardList, t: "Ovqatlar" },
    { href: "/statistika", icon: ChartColumn, t: "Statistika" },
  ];

  return (
    <div className="page">
      <header className="ls-head">
        <div>
          <h1>{group.name}</h1>
          <p className="ls-hint">{group.members.length} a&apos;zo</p>
        </div>
      </header>
      {error && <p className="ls-error">{error}</p>}

      <section className="ls-section ls-invite">
        <h2 className="ls-eyebrow">Taklif</h2>
        <div className="ls-code-row">
          <span className="ls-code" aria-label="Oila kodi">{group.code}</span>
          <button className={`iconbtn${copied ? " ok" : ""}`} onClick={copy} aria-label={copied ? "Nusxalandi" : "Nusxalash"}>
            {copied ? <Check className="ico" aria-hidden /> : <Copy className="ico" aria-hidden />}
          </button>
        </div>
        <button className="btn btn-primary" onClick={() => shareLink(group.inviteLink, `${group.name} oilasiga qo'shiling — Ovqat tanla`)}>
          <Send className="ico" aria-hidden /> Taklif yuborish
        </button>
        {isOwner && (
          <button
            className="ls-text-btn"
            onClick={async () => {
              if (await confirmDialog("Kod yangilansinmi? Eski kod va havola ishlamay qoladi.")) act(() => api("/api/group", { method: "PATCH", body: { regenerateCode: true } }));
            }}
          >
            <RefreshCw className="ico" aria-hidden /> Kodni yangilash
          </button>
        )}
      </section>

      <section className="ls-section">
        <h2 className="ls-eyebrow">A&apos;zolar</h2>
        <ul className="ls-list">
          {group.members.map((m) => (
            <li key={m.id} className="ls-member">
              <div className="ls-row">
                <Avatar name={m.name} size={36} />
                <span className="ls-main">
                  <span className="ls-title">
                    {m.name}
                    {m.isMe && <span className="ls-amount"> (siz)</span>}
                  </span>
                  <span className="ls-sub">
                    {m.isOwner && <><Crown className="ico" aria-hidden />Egasi<span aria-hidden>·</span></>}
                    {m.role === "oshpaz" ? <><ChefHat className="ico" aria-hidden />Oshpaz</> : <><UserRound className="ico" aria-hidden />A&apos;zo</>}
                  </span>
                </span>
              </div>
              {isOwner && (
                <div className="ls-tools">
                  <Chip active={m.role === "oshpaz"} onClick={() => act(() => api(`/api/members/${m.id}`, { method: "PATCH", body: { role: m.role === "oshpaz" ? "azo" : "oshpaz" } }))}>
                    <ChefHat className="ico" aria-hidden /> Oshpaz
                  </Chip>
                  {!m.isMe && (
                    <button
                      className="ls-text-btn danger"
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

      <section className="ls-section ls-notify">
        <h2 className="ls-eyebrow">Bot xabarlari</h2>
        <div className="ls-meals">
          {NOTIFY.map((n) => (
            <Chip
              key={n.key}
              active={notify === n.key}
              onClick={() => {
                setNotifyState(n.key);
                act(() => api("/api/me/settings", { method: "PATCH", body: { notify: n.key } }));
              }}
            >
              <Bell className="ico" aria-hidden /> {n.label}
            </Chip>
          ))}
        </div>
        <p className="ls-hint">{NOTIFY.find((n) => n.key === notify)?.hint}</p>
        {me.me!.writeAccess === false && (
          <p className="ls-warn"><TriangleAlert className="ico" aria-hidden />Bot sizga yoza olmaydi: Telegram&apos;da botni ishga tushiring (/start) yoki ruxsat bering.</p>
        )}
      </section>

      {!isCook && (
        <section className="ls-section">
          <h2 className="ls-eyebrow">Bo&apos;limlar</h2>
          <ul className="ls-list">
            {SECTIONS.map((i) => (
              <li key={i.href}>
                <Link href={i.href} className="ls-row">
                  <i.icon className="ico ls-lead" aria-hidden />
                  <span className="ls-main"><span className="ls-title">{i.t}</span></span>
                  <ChevronRight className="ico ls-chev" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="ls-bottom">
        {me.isSuper && (
          <Link href="/katalog" className="btn btn-secondary">
            <FolderCog className="ico" aria-hidden /> Asosiy katalog (superadmin)
          </Link>
        )}
        <button className="ls-text-btn danger" onClick={leave}>
          Oiladan chiqish
        </button>
      </div>
    </div>
  );
}
