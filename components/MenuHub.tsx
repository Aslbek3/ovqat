"use client";
import Link from "next/link";
import ExtrasManager from "./ExtrasManager";
import { useApp } from "./AppProvider";
import { CalendarDays, ChartColumn, ChevronRight, ClipboardList, ScrollText, type LucideIcon } from "lucide-react";

const ITEMS: { href: string; icon: LucideIcon; title: string; sub: string }[] = [
  { href: "/menyu/hafta", icon: CalendarDays, title: "Haftalik menyu", sub: "7 kunlik reja tuzing va saqlang" },
  { href: "/tarix", icon: ScrollText, title: "Tarix", sub: "Qachon nima pishirilgan" },
  { href: "/ovqatlar", icon: ClipboardList, title: "Ovqatlar", sub: "Ro'yxat, retseptlar, o'z taomlaringiz" },
  { href: "/statistika", icon: ChartColumn, title: "Statistika", sub: "Oylik hisobot" },
];

export default function MenuHub() {
  const { isCook } = useApp();
  return (
    <div className="page">
      <header className="ls-head">
        <h1>Menyu</h1>
      </header>
      <ul className="ls-list">
        {ITEMS.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="ls-row">
              <i.icon className="ico ls-lead" aria-hidden />
              <span className="ls-main">
                <span className="ls-title">{i.title}</span>
                <span className="ls-sub">{i.sub}</span>
              </span>
              <ChevronRight className="ico ls-chev" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      {isCook && <ExtrasManager />}
    </div>
  );
}