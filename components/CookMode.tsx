"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Bell, Check, Pause, Play, Timer, X } from "lucide-react";
import { hapticImpact, hapticNotify, hapticSelect } from "@/lib/telegram";

type Step = { id: number; text: string; minutes: number | null };
type Timer = { step: number; total: number; endsAt: number; pausedLeft: number | null };

const SWIPE = 60;

function fmt(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Uch marta qisqa "bip" (WebAudio — fayl kerak emas) */
function beep(ctx: AudioContext) {
  for (let k = 0; k < 3; k++) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = 880;
    o.connect(g);
    g.connect(ctx.destination);
    const t = ctx.currentTime + k * 0.45;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.start(t);
    o.stop(t + 0.32);
  }
}

/**
 * Pishirish rejimi: bitta qadam butun ekranda.
 * Ekran o'chmasligi uchun Wake Lock (ishlamasa jim o'tib ketadi).
 */
export default function CookMode({ name, steps, onClose }: { name: string; steps: Step[]; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [timer, setTimer] = useState<Timer | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [ringing, setRinging] = useState<number | null>(null); // tugagan taymer qadami
  const audio = useRef<AudioContext | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const step = steps[i];
  const last = i === steps.length - 1;

  // ---- Ekran o'chmasin ----
  useEffect(() => {
    let lock: { release(): Promise<void> } | null = null;
    let alive = true;
    const request = async () => {
      try {
        const wl = (navigator as Navigator & { wakeLock?: { request(t: "screen"): Promise<{ release(): Promise<void> }> } }).wakeLock;
        if (wl && alive) lock = await wl.request("screen");
      } catch {
        /* qo'llab-quvvatlanmaydi yoki ruxsat yo'q — jim o'tib ketamiz */
      }
    };
    request();
    const onVisible = () => document.visibilityState === "visible" && request();
    document.addEventListener("visibilitychange", onVisible);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", onVisible);
      lock?.release().catch(() => {});
      document.body.style.overflow = prevOverflow;
      audio.current?.close().catch(() => {});
    };
  }, []);

  const go = useCallback(
    (d: number) => {
      setI((cur) => {
        const next = Math.min(steps.length - 1, Math.max(0, cur + d));
        if (next !== cur) hapticSelect();
        return next;
      });
    },
    [steps.length],
  );

  // Klaviatura: ← →, Esc
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  // ---- Taymer ----
  useEffect(() => {
    if (!timer || timer.pausedLeft !== null) return;
    const iv = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(iv);
  }, [timer]);

  useEffect(() => {
    if (timer && timer.pausedLeft === null && now >= timer.endsAt) {
      setRinging(timer.step);
      setTimer(null);
    }
  }, [now, timer]);

  // Taymer tugaganda: ovoz + tebranish + Telegram haptic, "OK" bosilguncha (ko'pi bilan ~1 daqiqa) takrorlanadi
  useEffect(() => {
    if (ringing === null) return;
    let n = 0;
    const ring = () => {
      if (audio.current) {
        audio.current.resume().catch(() => {});
        beep(audio.current);
      }
      try {
        navigator.vibrate?.([400, 150, 400, 150, 400]);
      } catch {}
      hapticNotify("warning");
      setTimeout(() => hapticImpact("heavy"), 300);
      setTimeout(() => hapticImpact("heavy"), 600);
    };
    ring();
    const iv = setInterval(() => (++n >= 20 ? clearInterval(iv) : ring()), 3000);
    return () => clearInterval(iv);
  }, [ringing]);

  const startTimer = (minutes: number) => {
    // AudioContext foydalanuvchi bosganda yaratiladi — aks holda brauzer ovozni bloklaydi
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC && !audio.current) audio.current = new AC();
      audio.current?.resume().catch(() => {});
    } catch {}
    const total = minutes * 60_000;
    const t = Date.now();
    setNow(t);
    setTimer({ step: i, total, endsAt: t + total, pausedLeft: null });
    hapticImpact("medium");
  };

  const left = timer ? (timer.pausedLeft ?? timer.endsAt - now) : 0;

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  };

  return (
    <div className="rc-cook" role="dialog" aria-modal="true" aria-label={`${name} — pishirish rejimi`}>
      <div className="rc-cook-top">
        <button className="iconbtn" aria-label="Yopish" onClick={onClose}>
          <X className="ico" />
        </button>
        <span className="rc-cook-title">{name}</span>
        <span className="rc-cook-count">
          {i + 1} / {steps.length}
        </span>
      </div>
      <div className="rc-cook-progress" aria-hidden>
        <span style={{ transform: `scaleX(${(i + 1) / steps.length})` }} />
      </div>

      {timer && timer.step !== i && (
        <button className="rc-cook-chip" onClick={() => setI(timer.step)}>
          <Timer className="ico" aria-hidden /> {timer.step + 1}-qadam · {fmt(left)}
          {timer.pausedLeft !== null && " (pauza)"}
        </button>
      )}

      <div className="rc-cook-body" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (drag.current = null)}>
        <p className="rc-cook-label">{i + 1}-qadam</p>
        <p key={step.id} className="rc-cook-text">
          {step.text}
        </p>

        {step.minutes !== null && (
          <div className="rc-cook-timer">
            {timer && timer.step === i ? (
              <>
                <div className="rc-cook-clock" aria-live="polite">
                  {fmt(left)}
                </div>
                <div className="rc-cook-bar" aria-hidden>
                  <span style={{ transform: `scaleX(${Math.max(0, left / timer.total)})` }} />
                </div>
                <div className="rc-cook-timer-actions">
                  {timer.pausedLeft === null ? (
                    <button className="btn btn-secondary" onClick={() => setTimer({ ...timer, pausedLeft: timer.endsAt - Date.now() })}>
                      <Pause className="ico" aria-hidden /> Pauza
                    </button>
                  ) : (
                    <button
                      className="btn btn-secondary"
                      onClick={() => {
                        const t = Date.now();
                        setNow(t);
                        setTimer({ ...timer, endsAt: t + timer.pausedLeft!, pausedLeft: null });
                      }}
                    >
                      <Play className="ico" aria-hidden /> Davom etish
                    </button>
                  )}
                  <button className="btn rc-cook-stop" onClick={() => setTimer(null)}>
                    To&apos;xtatish
                  </button>
                </div>
              </>
            ) : (
              <button className="btn btn-secondary rc-cook-start" onClick={() => startTimer(step.minutes!)}>
                <Timer className="ico" aria-hidden /> Taymer: {step.minutes} daq
              </button>
            )}
          </div>
        )}
      </div>

      <div className="rc-cook-nav">
        <button className="btn btn-secondary rc-cook-nav-btn" onClick={() => go(-1)} disabled={i === 0}>
          <ArrowLeft className="ico" aria-hidden /> Oldingi
        </button>
        {last ? (
          <button
            className="btn btn-cta rc-cook-nav-btn"
            onClick={() => {
              hapticNotify("success");
              onClose();
            }}
          >
            Tayyor <Check className="ico" aria-hidden />
          </button>
        ) : (
          <button className="btn btn-primary rc-cook-nav-btn" onClick={() => go(1)}>
            Keyingi <ArrowRight className="ico" aria-hidden />
          </button>
        )}
      </div>

      {ringing !== null && (
        <div className="rc-alarm" role="alertdialog" aria-label="Taymer tugadi">
          <div className="rc-alarm-card">
            <span className="rc-alarm-icon" aria-hidden>
              <Bell className="ico" />
            </span>
            <p className="rc-alarm-title">Vaqt tugadi!</p>
            <p className="rc-hint">{ringing + 1}-qadam</p>
            <button
              className="btn btn-primary rc-cook-nav-btn"
              onClick={() => {
                setI(ringing);
                setRinging(null);
              }}
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
