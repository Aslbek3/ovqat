"use client";
// Telegram WebApp bilan ishlash. Oddiy brauzerda hamma funksiyalar xavfsiz "hech narsa qilmaydi".

type HapticStyle = "light" | "medium" | "heavy" | "rigid" | "soft";
type NotifType = "error" | "success" | "warning";

export type TgWebApp = {
  platform: string;
  version: string;
  colorScheme: "light" | "dark";
  initData: string;
  ready(): void;
  expand(): void;
  isVersionAtLeast(v: string): boolean;
  onEvent(event: string, cb: () => void): void;
  offEvent(event: string, cb: () => void): void;
  setHeaderColor?(color: string): void;
  setBackgroundColor?(color: string): void;
  showConfirm?(message: string, cb: (ok: boolean) => void): void;
  openLink?(url: string, options?: { try_instant_view?: boolean }): void;
  HapticFeedback?: {
    impactOccurred(style: HapticStyle): void;
    notificationOccurred(type: NotifType): void;
    selectionChanged(): void;
  };
  BackButton?: { show(): void; hide(): void; onClick(cb: () => void): void; offClick(cb: () => void): void };
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TgWebApp };
  }
}

/** Faqat Telegram ichida ochilganda WebApp qaytaradi */
export function getTg(): TgWebApp | null {
  if (typeof window === "undefined") return null;
  const tg = window.Telegram?.WebApp;
  if (!tg || !tg.platform || tg.platform === "unknown") return null;
  return tg;
}

export function hapticImpact(style: HapticStyle = "light") {
  try {
    const tg = getTg();
    if (tg?.isVersionAtLeast("6.1")) tg.HapticFeedback?.impactOccurred(style);
  } catch {}
}

export function hapticNotify(type: NotifType) {
  try {
    const tg = getTg();
    if (tg?.isVersionAtLeast("6.1")) tg.HapticFeedback?.notificationOccurred(type);
  } catch {}
}

export function hapticSelect() {
  try {
    const tg = getTg();
    if (tg?.isVersionAtLeast("6.1")) tg.HapticFeedback?.selectionChanged();
  } catch {}
}

/** Tashqi havola: Telegram ichida Telegram.WebApp.openLink, brauzerda yangi oyna */
export function openExternal(url: string) {
  const tg = getTg();
  if (tg?.openLink) {
    tg.openLink(url);
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

/** Telegram ichida — Telegram dialogi, brauzerda — window.confirm */
export function confirmDialog(message: string): Promise<boolean> {
  const tg = getTg();
  if (tg?.showConfirm && tg.isVersionAtLeast("6.2")) {
    return new Promise((resolve) => tg.showConfirm!(message, resolve));
  }
  return Promise.resolve(window.confirm(message));
}

/**
 * Telegram BackButton — oyna (sheet) ochiq paytda ko'rsatiladi.
 * useEffect ichida chaqiriladi, tozalash funksiyasini qaytaradi.
 */
export function bindTgBackButton(active: boolean, onBack: () => void) {
  const tg = getTg();
  if (!tg?.BackButton || !tg.isVersionAtLeast("6.1")) return () => {};
  if (!active) {
    tg.BackButton.hide();
    return () => {};
  }
  tg.BackButton.show();
  tg.BackButton.onClick(onBack);
  return () => {
    tg.BackButton!.offClick(onBack);
    tg.BackButton!.hide();
  };
}
