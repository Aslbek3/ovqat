"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Onboarding, { JoinConfirm } from "./Onboarding";
import { HomeSkeleton } from "./Skeleton";
import { api } from "@/lib/client";
import { askWriteAccess, getStartParam, getTg } from "@/lib/telegram";
import type { MeDTO } from "@/lib/types";

type Ctx = {
  me: MeDTO;
  /** Oshpaz (rejani belgilaydi, taom/retsept tahrirlaydi...) */
  isCook: boolean;
  isOwner: boolean;
  refresh: () => Promise<void>;
};

const AppCtx = createContext<Ctx | null>(null);

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp: AppProvider ichida emas");
  return c;
}

type Phase = "loading" | "outside" | "error" | "onboard" | "join" | "ready";

/**
 * Darvoza: Telegram tashqarisida — "Bu ilova Telegram ichida ishlaydi"; oilasi yo'q bo'lsa — yaratish yoki
 * kod bilan qo'shilish (start_param bo'lsa — "[Oila]ga qo'shilasizmi?"); aks holda ilova.
 */
export default function AppProvider({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [me, setMe] = useState<MeDTO | null>(null);
  const [error, setError] = useState("");
  const [joinCode, setJoinCode] = useState<string | null>(null);
  const asked = useRef(false);

  const refresh = useCallback(async () => {
    const data = await api<MeDTO>("/api/me");
    setMe(data);
    return data;
  }, []);

  useEffect(() => {
    const inTelegram = !!getTg();
    if (!inTelegram && process.env.NODE_ENV !== "development") {
      setPhase("outside");
      return;
    }
    refresh()
      .then((data) => {
        if (data.group) return setPhase("ready");
        const code = getStartParam() ?? (process.env.NODE_ENV === "development" ? new URLSearchParams(location.search).get("code") : null);
        setJoinCode(code);
        setPhase(code ? "join" : "onboard");
      })
      .catch((e: Error) => {
        setError(e.message);
        setPhase("error");
      });
  }, [refresh]);

  // Birinchi ochilganda xabar yuborishga ruxsat so'raymiz (rad etilsa ham ilova ishlayveradi)
  useEffect(() => {
    if (phase !== "ready" || !me?.me || me.me.writeAccess !== null || asked.current) return;
    asked.current = true;
    askWriteAccess().then((granted) => {
      if (granted !== null) api("/api/me/settings", { method: "PATCH", body: { writeAccess: granted } }).catch(() => {});
    });
  }, [phase, me]);

  if (phase === "outside") return <OutsideTelegram />;
  if (phase === "loading")
    return (
      <div className="page home">
        <HomeSkeleton />
      </div>
    );
  if (phase === "error")
    return (
      <div className="page">
        <div className="empty-state">
          <div className="empty-illus" aria-hidden>
            ⚠️
          </div>
          <p className="stage-title">Kirib bo&apos;lmadi</p>
          <p className="muted">{error}</p>
          <button className="btn btn-primary" onClick={() => location.reload()}>
            Qayta urinish
          </button>
        </div>
      </div>
    );
  if (phase === "join" && joinCode)
    return <JoinConfirm code={joinCode} onDone={async () => { await refresh(); setPhase("ready"); }} onSkip={() => setPhase("onboard")} />;
  if (phase === "onboard")
    return <Onboarding onDone={async () => { await refresh(); setPhase("ready"); }} />;
  if (!me?.group || !me.me) return null;

  return (
    <AppCtx.Provider value={{ me, isCook: me.me.role === "oshpaz", isOwner: me.me.isOwner, refresh: async () => void (await refresh()) }}>
      {children}
    </AppCtx.Provider>
  );
}

function OutsideTelegram() {
  const [bot, setBot] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((c: { botUsername?: string }) => setBot(c.botUsername || null))
      .catch(() => {});
  }, []);
  return (
    <div className="page outside">
      <div className="empty-state">
        <div className="empty-illus" aria-hidden>
          📱
        </div>
        <p className="stage-title">Bu ilova Telegram ichida ishlaydi</p>
        <p className="muted">Ovqat tanla faqat Telegram Mini App sifatida ochiladi. Botga o&apos;tib, ilovani u yerdan oching.</p>
        {bot && (
          <a className="btn btn-primary btn-xl" href={`https://t.me/${bot}`}>
            Botga o&apos;tish
          </a>
        )}
      </div>
    </div>
  );
}