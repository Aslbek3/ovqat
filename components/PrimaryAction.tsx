"use client";
import { useEffect } from "react";
import { bindMainButton, hasMainButton } from "@/lib/telegram";

/**
 * Ekrandagi BITTA asosiy amal (CTA, anor rangida).
 * Telegram ichida — pastdagi MainButton (rangi --cta, setParams bilan); tashqarida — pastga yopishgan tugma
 * (pastki menyu ustida). `inline` — oyna (sheet) ichida oddiy oqimda.
 */
export default function PrimaryAction({
  text,
  onClick,
  disabled = false,
  loading = false,
  visible = true,
  inline = false,
}: {
  text: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  visible?: boolean;
  inline?: boolean;
}) {
  useEffect(() => bindMainButton({ text, onClick, visible, disabled: disabled || loading, loading }), [text, onClick, visible, disabled, loading]);
  if (!visible || hasMainButton()) return null;
  const btn = (
    <button className="btn btn-cta btn-block" onClick={onClick} disabled={disabled || loading}>
      {loading ? "Kuting…" : text}
    </button>
  );
  return inline ? btn : <div className="sticky-cta">{btn}</div>;
}