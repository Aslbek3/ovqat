"use client";
import Link from "next/link";
import ExtrasManager from "./ExtrasManager";
import { useApp } from "./AppProvider";

const ITEMS = [
  { href: "/menyu/hafta", icon: "📅", title: "Haftalik menyu", sub: "7 kunlik reja tuzing va saqlang" },
  { href: "/tarix", icon: "📜", title: "Tarix", sub: "Qachon nima pishirilgan" },
  { href: "/ovqatlar", icon: "📋", title: "Ovqatlar", sub: "Ro'yxat, retseptlar, o'z taomlaringiz" },
  { href: "/statistika", icon: "📊", title: "Statistika", sub: "Oylik hisobot" },
];

export default function MenuHub() {
  const { isCook } = useApp();
  return (
    <div className="page">
      <header className="page-head">
        <h1>📅 Menyu</h1>
      </header>
      <ul className="list">
        {ITEMS.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="row row-btn hub-row">
              <span className="row-emoji" aria-hidden>{i.icon}</span>
              <span className="row-main">
                <span className="row-title">{i.title}</span>
                <span className="muted small">{i.sub}</span>
              </span>
              <span className="chev muted" aria-hidden>›</span>
            </Link>
          </li>
        ))}
      </ul>
      {isCook && <ExtrasManager />}
    </div>
  );
}