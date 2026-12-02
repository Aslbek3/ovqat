// Dizayn tizimining umumiy bo'laklari (docs/design/DESIGN.md). Hamma sahifa shulardan foydalanadi.
import { Clock, Coins, Users } from "lucide-react";
import { priceOf } from "@/lib/constants";

/** Taom turi → CSS klass (--cat-bg / --cat-ink beradi) */
export const catClass = (category?: string | null) => (category ? `cat-${category}` : "cat-none");

/** Taom "rasmi": kategoriya rangidagi doira ichida emoji (emoji FAQAT shu yerda ishlatiladi) */
export function CatCircle({ emoji, category, size = 56, className = "" }: { emoji: string; category?: string | null; size?: number; className?: string }) {
  return (
    <span className={`cat-circle ${catClass(category)} ${className}`} style={{ ["--s" as string]: `${size}px` }} aria-hidden>
      {emoji}
    </span>
  );
}

const AVATAR_CATS = ["suyuq", "quyuq", "xamirli", "salat"];
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Ism bosh harfi bilan doira (rangi ismdan) */
export function Avatar({ name, size = 24 }: { name: string; size?: number }) {
  return (
    <span className={`avatar cat-${AVATAR_CATS[hash(name) % AVATAR_CATS.length]}`} style={{ ["--s" as string]: `${size}px` }} title={name}>
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

/** Ovoz berganlar: bir-birining ustiga tushgan avatarlar */
export function AvatarStack({ names, max = 4 }: { names: string[]; max?: number }) {
  if (names.length === 0) return null;
  const shown = names.slice(0, max);
  return (
    <span className="avatar-stack" aria-label={names.join(", ")}>
      {shown.map((n, i) => (
        <Avatar key={`${n}-${i}`} name={n} />
      ))}
      {names.length > max && <span className="avatar cat-none">+{names.length - max}</span>}
    </span>
  );
}

/** ⏱ vaqt · 👥 kishi · 💰 narx — lucide ikonkalar, hint rangida (har biri ixtiyoriy) */
export function MetaRow({ time, servings, price, className = "" }: { time?: number | null; servings?: number | null; price?: number | null; className?: string }) {
  return (
    <span className={`meta ${className}`}>
      {time ? (
        <span>
          <Clock className="ico" aria-hidden /> {time} daq
        </span>
      ) : null}
      {servings ? (
        <span>
          <Users className="ico" aria-hidden /> {servings} kishi
        </span>
      ) : null}
      {price ? (
        <span>
          <Coins className="ico" aria-hidden /> {priceOf(price).label}
        </span>
      ) : null}
    </span>
  );
}

/** Ilovadagi YAGONA naqsh: atlas/ikat chiziq (faqat "Bugun" kartasida) */
export function Ikat({ className = "" }: { className?: string }) {
  return (
    <svg className={`ikat ${className}`} viewBox="0 0 320 14" preserveAspectRatio="none" aria-hidden focusable="false">
      <defs>
        <pattern id="ikat-p" width="32" height="14" patternUnits="userSpaceOnUse">
          <path d="M16 1 L24 7 L16 13 L8 7 Z" fill="currentColor" />
          <path d="M16 4.2 L20.4 7 L16 9.8 L11.6 7 Z" fill="var(--surface)" />
          <path d="M0 7 L4.5 2.5 L9 7 L4.5 11.5 Z M23 7 L27.5 2.5 L32 7 L27.5 11.5 Z" fill="currentColor" opacity="0.5" />
        </pattern>
      </defs>
      <rect width="320" height="14" fill="url(#ikat-p)" />
    </svg>
  );
}