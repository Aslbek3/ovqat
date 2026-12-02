"use client";
import { useCallback, useEffect, useState } from "react";
import PrimaryAction from "./PrimaryAction";
import { api } from "@/lib/client";
import { hapticNotify } from "@/lib/telegram";

const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;

/** Birinchi ochilganda: "Oila yaratish" yoki "Kod bilan qo'shilish" */
export default function Onboarding({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<"menu" | "create" | "join">("menu");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [preview, setPreview] = useState<{ name: string; members: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const create = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      await api("/api/groups", { method: "POST", body: { name } });
      hapticNotify("success");
      onDone();
    } catch (e) {
      setError((e as Error).message);
      hapticNotify("error");
      setBusy(false);
    }
  }, [name, onDone]);

  const check = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      setPreview(await api(`/api/groups/join?code=${encodeURIComponent(code)}`));
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }, [code]);

  const join = useCallback(async () => {
    setBusy(true);
    try {
      await api("/api/groups/join", { method: "POST", body: { code } });
      hapticNotify("success");
      onDone();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }, [code, onDone]);

  return (
    <div className="page onboard">
      <header className="page-head">
        <h1>🍽️ Ovqat tanla</h1>
        <p className="muted">Oilangiz bilan birga bugun nima pishirishni hal qiling</p>
      </header>

      {mode === "menu" && (
        <div className="onboard-menu">
          <button className="onboard-card" onClick={() => setMode("create")}>
            <span className="onboard-ico" aria-hidden>👨‍👩‍👧</span>
            <b>Oila yaratish</b>
            <span className="muted small">Yangi oila ochasiz va boshqalarni taklif qilasiz</span>
          </button>
          <button className="onboard-card" onClick={() => setMode("join")}>
            <span className="onboard-ico" aria-hidden>🔑</span>
            <b>Kod bilan qo&apos;shilish</b>
            <span className="muted small">Oila egasidan olgan 6 belgili kodni kiriting</span>
          </button>
        </div>
      )}

      {mode === "create" && (
        <section className="panel onboard-form">
          <label className="label" htmlFor="gname">Oila nomi</label>
          <input id="gname" className="input" value={name} maxLength={40} placeholder="Masalan: Karimovlar" autoFocus onChange={(e) => setName(e.target.value)} />
          {error && <p className="error">{error}</p>}
          <button className="link-btn" onClick={() => { setMode("menu"); setError(""); }}>← Orqaga</button>
          <PrimaryAction text="Oilani yaratish" onClick={create} disabled={name.trim().length < 2} loading={busy} />
        </section>
      )}

      {mode === "join" && (
        <section className="panel onboard-form">
          <label className="label" htmlFor="gcode">Oila kodi</label>
          <input
            id="gcode"
            className="input code-input"
            value={code}
            maxLength={6}
            autoCapitalize="characters"
            autoComplete="off"
            placeholder="ABC234"
            autoFocus
            onChange={(e) => { setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")); setPreview(null); }}
          />
          {code.length > 0 && code.length < 6 && !error && <p className="muted small">Kod 6 ta harf va raqamdan iborat ({code.length}/6)</p>}
          {preview && (
            <p className="notice">
              <span><b>{preview.name}</b> — {preview.members} a&apos;zo</span>
            </p>
          )}
          {error && <p className="error">{error}</p>}
          <button className="link-btn" onClick={() => { setMode("menu"); setError(""); setPreview(null); }}>← Orqaga</button>
          {preview ? (
            <PrimaryAction text={`«${preview.name}»ga qo'shilish`} onClick={join} loading={busy} />
          ) : (
            <PrimaryAction text="Tekshirish" onClick={check} disabled={!CODE_RE.test(code)} loading={busy} />
          )}
        </section>
      )}
    </div>
  );
}

/** Taklif havolasi (start_param) bilan ochilganda: "[Oila nomi]ga qo'shilasizmi?" */
export function JoinConfirm({ code, onDone, onSkip }: { code: string; onDone: () => void; onSkip: () => void }) {
  const [info, setInfo] = useState<{ name: string; members: number } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ name: string; members: number }>(`/api/groups/join?code=${encodeURIComponent(code)}`)
      .then(setInfo)
      .catch((e: Error) => setError(e.message));
  }, [code]);

  const join = useCallback(async () => {
    setBusy(true);
    try {
      await api("/api/groups/join", { method: "POST", body: { code } });
      hapticNotify("success");
      onDone();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }, [code, onDone]);

  return (
    <div className="page">
      <div className="empty-state">
        <div className="empty-illus" aria-hidden>👨‍👩‍👧</div>
        {info ? (
          <>
            <p className="stage-title">«{info.name}»ga qo&apos;shilasizmi?</p>
            <p className="muted">Oilada hozir {info.members} a&apos;zo bor. Siz «a&apos;zo» sifatida qo&apos;shilasiz.</p>
          </>
        ) : error ? (
          <p className="stage-title">Taklif ishlamadi</p>
        ) : (
          <p className="muted">Tekshirilmoqda…</p>
        )}
        {error && <p className="error">{error}</p>}
        {info && <PrimaryAction text="Qo'shilish" onClick={join} loading={busy} />}
        <button className="link-btn" onClick={onSkip}>{info ? "Hozir emas" : "Orqaga"}</button>
      </div>
    </div>
  );
}