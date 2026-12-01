"use client";
import { hapticSelect } from "@/lib/telegram";

export default function Chip({
  active,
  onClick,
  children,
  className = "",
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`chip${active ? " active" : ""} ${className}`}
      aria-pressed={active}
      onClick={() => {
        hapticSelect();
        onClick();
      }}
    >
      {children}
    </button>
  );
}

export function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}
