"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { hapticSelect } from "@/lib/telegram";

const TABS = [
  { href: "/", label: "Bosh sahifa", icon: "🏠" },
  { href: "/tarix", label: "Tarix", icon: "📜" },
  { href: "/ovqatlar", label: "Ovqatlar", icon: "📋" },
] as const;

export default function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="bottom-nav" aria-label="Asosiy menyu">
      {TABS.map((t) => {
        const active = t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`nav-item${active ? " active" : ""}`}
            aria-current={active ? "page" : undefined}
            onClick={hapticSelect}
          >
            <span className="nav-icon" aria-hidden>
              {t.icon}
            </span>
            <span>{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
