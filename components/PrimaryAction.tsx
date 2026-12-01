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
}: {
  text: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  visible?: boolean;
}) {
  useEffect(() => bindMainButton({ text, onClick, visible, disabled: disabled || loading, loading }), [text, onClick, visible, disabled, loading]);
  if (!visible || hasMainButton()) return null;
  return (
    <button className="btn btn-primary btn-xxl" onClick={onClick} disabled={disabled || loading}>
      {loading ? "Kuting…" : text}
    </button>
  );
}