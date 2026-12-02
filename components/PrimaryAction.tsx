"use client";
import { useEffect } from "react";
import { bindMainButton, hasMainButton } from "@/lib/telegram";

/**
 * Asosiy amal tugmasi: Telegram ichida — pastdagi MainButton, boshqa joyda — oddiy katta tugma.
 */
export default function PrimaryAction({
  text,
  onClick,
  disabled = false,
  loading = false,
  visible = true,
  sticky = false,
}: {
  text: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  visible?: boolean;
  /** Brauzerda: tugma pastki menyu tepasida qotib turadi (uzun sahifalar uchun) */
  sticky?: boolean;
}) {
  useEffect(() => bindMainButton({ text, onClick, visible, disabled: disabled || loading, loading }), [text, onClick, visible, disabled, loading]);
  if (!visible || hasMainButton()) return null;
  const btn = (
    <button className="btn btn-primary btn-xxl" onClick={onClick} disabled={disabled || loading}>
      {loading ? "Kuting…" : text}
    </button>
  );
  return sticky ? <div className="primary-action-sticky">{btn}</div> : btn;
}