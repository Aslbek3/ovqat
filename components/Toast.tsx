"use client";
import { useEffect, useRef } from "react";

export type ToastData = { id: number; text: string; onUndo?: () => void; /** Tugma yozuvi (standart: "Bekor qilish") */ actionLabel?: string };

export const TOAST_MS = 5000;

/** Pastda chiqadigan xabarcha: 5 soniya, "Bekor qilish" tugmasi bilan */
export default function Toast({ toast, onClose }: { toast: ToastData; onClose: () => void }) {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const t = setTimeout(() => close.current(), TOAST_MS);
    return () => clearTimeout(t);
  }, [toast.id]);

  return (
    <div className="toast" role="status" key={toast.id}>
      <span className="toast-text">{toast.text}</span>
      {toast.onUndo && (
        <button
          className="toast-undo"
          onClick={() => {
            toast.onUndo!();
            close.current();
          }}
        >
          {toast.actionLabel ?? "Bekor qilish"}
        </button>
      )}
      <span className="toast-bar" style={{ animationDuration: `${TOAST_MS}ms` }} aria-hidden />
    </div>
  );
}
