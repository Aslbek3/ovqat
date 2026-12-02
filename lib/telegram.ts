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
  openTelegramLink?(url: string): void;
  requestWriteAccess?(cb: (granted: boolean) => void): void;
  initDataUnsafe?: { start_param?: string };
  MainButton?: {
    setText(text: string): void;
    show(): void;
    hide(): void;
    enable(): void;
    disable(): void;
    showProgress(leaveActive?: boolean): void;
    hideProgress(): void;
    onClick(cb: () => void): void;
    offClick(cb: () => void): void;
  };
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
  // Telegram ichida ekanini PLATFORMA bo'yicha emas, initData bo'yicha aniqlaymiz (telefon, Desktop, Web)
  if (!tg || typeof tg.initData !== "string" || tg.initData.length === 0) return null;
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

/** Mini App start_param (taklif kodi): t.me/<bot>/<app>?startapp=<kod> */
export function getStartParam(): string | null {
  return getTg()?.initDataUnsafe?.start_param ?? null;
}

/** Xabar yuborishga ruxsat so'rash. Rad etilsa ham ilova ishlayveradi. */
export function askWriteAccess(): Promise<boolean | null> {
  const tg = getTg();
  if (!tg?.requestWriteAccess || !tg.isVersionAtLeast("6.9")) return Promise.resolve(null);
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 30000);
    try {
      tg.requestWriteAccess!((granted) => {
        clearTimeout(timer);
        resolve(granted);
      });
    } catch {
      clearTimeout(timer);
      resolve(null);
    }
  });
}

/** Telegram'ning ulashish oynasi (taklif havolasini yuborish) */
export function shareLink(url: string, text: string) {
  const share = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  const tg = getTg();
  if (tg?.openTelegramLink) tg.openTelegramLink(share);
  else window.open(share, "_blank", "noopener,noreferrer");
}

/**
 * Telegram MainButton. Telegram ichida bo'lsa — pastdagi asosiy tugma ko'rsatiladi va `true` qaytadi
 * (komponent o'z tugmasini yashiradi); aks holda `false` — oddiy tugma ishlatiladi.
 * useEffect ichida chaqiriladi.
 */
export function bindMainButton(opts: { text: string; onClick: () => void; visible: boolean; disabled?: boolean; loading?: boolean }) {
  const tg = getTg();
  const mb = tg?.MainButton;
  if (!tg || !mb || !tg.isVersionAtLeast("6.1") || !opts.visible) {
    mb?.hide();
    return () => {};
  }
  mb.setText(opts.text);
  if (opts.disabled) mb.disable();
  else mb.enable();
  if (opts.loading) mb.showProgress(true);
  else mb.hideProgress();
  mb.onClick(opts.onClick);
  mb.show();
  return () => {
    mb.offClick(opts.onClick);
    mb.hideProgress();
    mb.hide();
  };
}

export const hasMainButton = () => {
  const tg = getTg();
  return !!tg?.MainButton && tg.isVersionAtLeast("6.1");
};
// ---- 7-bosqich: ulashish (faqat qo'shildi) ----

/** Telegram ichidagi havolani ochadi (t.me/share/url ...). Brauzerda yangi oyna. */
export function openTelegramLink(url: string) {
  const tg = getTg();
  if (tg?.openTelegramLink) tg.openTelegramLink(url);
  else if (typeof window !== "undefined") window.open(url, "_blank", "noopener,noreferrer");
}

/** Matnni almashish buferiga nusxalaydi (navigator.clipboard, bo'lmasa textarea). */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:-1000px;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    const done = document.execCommand("copy");
    document.body.removeChild(ta);
    return done;
  } catch {
    return false;
  }
}
