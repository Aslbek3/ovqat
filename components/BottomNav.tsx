"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { hapticSelect } from "@/lib/telegram";
import { useApp } from "./AppProvider";

type Tab = { href: string; label: string; icon: string; also?: string[] };

// Oshpaz: Bosh sahifa / Bozorlik / Menyu / Oila. A'zo: Bugun / Bozorlik / Oila.
// Tarix, ovqatlar, statistika — oshpazda "Menyu", a'zoda "Oila" ichida.
const SUB = ["/tarix", "/ovqatlar", "/statistika", "/katalog", "/retsept"];
const COOK_TABS: Tab[] = [
  { href: "/", label: "Bosh sahifa", icon: "🏠" },
  { href: "/bozorlik", label: "Bozorlik", icon: "🛒" },
  { href: "/menyu", label: "Menyu", icon: "📅", also: SUB },
  { href: "/oila", label: "Oila", icon: "👨‍👩‍👧" },
];
const MEMBER_TABS: Tab[] = [
  { href: "/", label: "Bugun", icon: "🏠" },
  { href: "/bozorlik", label: "Bozorlik", icon: "🛒" },
  { href: "/oila", label: "Oila", icon: "👨‍👩‍👧", also: SUB },
];

export default function BottomNav() {
  const pathname = usePathname();
  const { isCook } = useApp();
  const tabs = isCook ? COOK_TABS : MEMBER_TABS;
  const active = (t: Tab) => (t.href === "/" ? pathname === "/" : pathname.startsWith(t.href) || !!t.also?.some((p) => pathname.startsWith(p)));
  return (
    <nav className="bottom-nav" aria-label="Asosiy menyu">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} className={`nav-item${active(t) ? " active" : ""}`} aria-current={active(t) ? "page" : undefined} onClick={hapticSelect}>
          <span className="nav-icon" aria-hidden>
            {t.icon}
          </span>
          <span>{t.label}</span>
        </Link>
      ))}
    </nav>
  );
}