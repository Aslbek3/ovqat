"use client";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ChevronRight, KeyRound, UsersRound } from "lucide-react";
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

  const back = () => {
    setMode("menu");
    setError("");
    setPreview(null);
  };

  return (
    <div className="page ob">
      <header className="ob-head">
        <h1>Ovqat tanla</h1>
        <p className="hint-text">Oilangiz bilan birga bugun nima pishirishni hal qiling.</p>
      </header>

      {mode === "menu" && (
        <div className="ob-options">
          <button className="ob-option" onClick={() => setMode("create")}>
            <span className="ob-ico">
              <UsersRound strokeWidth={2} aria-hidden />
            </span>
            <span className="ob-text">
              <b>Oila yaratish</b>
              <span>Yangi oila ochasiz va boshqalarni taklif qilasiz</span>
            </span>
            <ChevronRight className="ob-chev" aria-hidden />
          </button>
          <button className="ob-option" onClick={() => setMode("join")}>
            <span className="ob-ico">
              <KeyRound strokeWidth={2} aria-hidden />
            </span>
            <span className="ob-text">
              <b>Kod bilan qo&apos;shilish</b>
              <span>Oila egasidan olgan 6 belgili kodni kiriting</span>
            </span>
            <ChevronRight className="ob-chev" aria-hidden />
          </button>
        </div>
      )}

      {mode === "create" && (
        <section className="ob-form">
          <button className="ob-back" onClick={back}>
            <ArrowLeft className="ico" aria-hidden /> Orqaga
          </button>
          <label className="label" htmlFor="gname">
            Oila nomi
          </label>
          <input id="gname" className="input" value={name} maxLength={40} placeholder="Masalan: Karimovlar" autoFocus onChange={(e) => setName(e.target.value)} />
          {error && <p className="error">{error}</p>}
          <PrimaryAction text="Oilani yaratish" onClick={create} disabled={name.trim().length < 2} loading={busy} />
        </section>
      )}

      {mode === "join" && (
        <section className="ob-form">
          <button className="ob-back" onClick={back}>
            <ArrowLeft className="ico" aria-hidden /> Orqaga
          </button>
          <label className="label" htmlFor="gcode">
            Oila kodi
          </label>
          <input
            id="gcode"
            className="input code-input"
            value={code}
            maxLength={6}
            autoCapitalize="characters"
            autoComplete="off"
            placeholder="ABC234"
            autoFocus
            onChange={(e) => {
              setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""));
              setPreview(null);
            }}
          />
          {preview && (
            <p className="ob-preview">
              <b>{preview.name}</b> — {preview.members} a&apos;zo
            </p>
          )}
          {error && <p className="error">{error}</p>}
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
    <div className="page ob">
      <header className="ob-head">
        <span className="ob-ico big">
          <UsersRound strokeWidth={2} aria-hidden />
        </span>
        {info ? (
          <>
            <h1>«{info.name}»ga qo&apos;shilasizmi?</h1>
            <p className="hint-text">Oilada hozir {info.members} a&apos;zo bor. Siz «a&apos;zo» sifatida qo&apos;shilasiz.</p>
          </>
        ) : error ? (
          <h1>Taklif ishlamadi</h1>
        ) : (
          <p className="hint-text">Tekshirilmoqda…</p>
        )}
      </header>
      {error && <p className="error">{error}</p>}
      {info && <PrimaryAction text="Qo'shilish" onClick={join} loading={busy} />}
      <button className="ob-skip" onClick={onSkip}>
        {info ? "Hozir emas" : "Orqaga"}
      </button>
    </div>
  );
}