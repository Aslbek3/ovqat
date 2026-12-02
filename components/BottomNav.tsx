"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, House, ShoppingCart, UsersRound, type LucideIcon } from "lucide-react";
import { hapticSelect } from "@/lib/telegram";
import { useApp } from "./AppProvider";

type Tab = { href: string; label: string; Icon: LucideIcon; also?: string[] };

// Oshpaz: Bosh sahifa / Bozorlik / Menyu / Oila. A'zo: Bugun / Bozorlik / Oila.
// Tarix, ovqatlar, statistika — oshpazda "Menyu", a'zoda "Oila" ichida.
const SUB = ["/tarix", "/ovqatlar", "/statistika", "/katalog", "/retsept"];
const COOK_TABS: Tab[] = [
  { href: "/", label: "Bosh sahifa", Icon: House },
  { href: "/bozorlik", label: "Bozorlik", Icon: ShoppingCart },
  { href: "/menyu", label: "Menyu", Icon: CalendarDays, also: SUB },
  { href: "/oila", label: "Oila", Icon: UsersRound },
];
const MEMBER_TABS: Tab[] = [
  { href: "/", label: "Bugun", Icon: House },
  { href: "/bozorlik", label: "Bozorlik", Icon: ShoppingCart },
  { href: "/oila", label: "Oila", Icon: UsersRound, also: SUB },
];

export default function BottomNav() {
  const pathname = usePathname();
  const { isCook } = useApp();
  const tabs = isCook ? COOK_TABS : MEMBER_TABS;
  const active = (t: Tab) => (t.href === "/" ? pathname === "/" : pathname.startsWith(t.href) || !!t.also?.some((p) => pathname.startsWith(p)));
  return (
    <nav className="bottom-nav" aria-label="Asosiy menyu">
      {tabs.map(({ href, label, Icon, also }) => {
        const on = active({ href, label, Icon, also });
        return (
          <Link key={href} href={href} className={`nav-item${on ? " active" : ""}`} aria-current={on ? "page" : undefined} onClick={hapticSelect}>
            <span className="nav-bar" aria-hidden />
            <Icon className="nav-ico" strokeWidth={2} aria-hidden />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}