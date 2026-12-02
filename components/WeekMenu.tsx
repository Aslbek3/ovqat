"use client";
import { useEffect, useState } from "react";
import Chip from "./Chip";
import PrimaryAction from "./PrimaryAction";
import { useApp } from "./AppProvider";
import { MEALS, categoryOf, type MealKey, type PickedDish } from "@/lib/constants";
import { api } from "@/lib/client";
import { dayKey, relativeDayLabel, weekdayName } from "@/lib/dates";
import { hapticImpact, hapticNotify } from "@/lib/telegram";
import { shareWeek, type ShareResult } from "@/lib/share-client";
import type { PickResponse } from "@/lib/pick-core";
import type { PlanDTO } from "@/lib/types";

type Day = { date: string; dish: PickedDish | null };

/** Haftalik menyu (oshpaz): 7 kun, og'irlikli random, hafta ichida takrorlanmaydi */
export default function WeekMenu() {
  const { isCook } = useApp();
  const [meal, setMeal] = useState<MealKey>("kechki");
  const [days, setDays] = useState<Day[] | null>(null);
  const [existing, setExisting] = useState<Map<string, PlanDTO>>(new Map());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<string | null>(null);

  const generate = async (m = meal) => {
    setBusy(true);
    setError("");
    setSaved(null);
    try {
      const d = await api<Day[]>("/api/menu/generate", { method: "POST", body: { meal: m } });
      setDays(d);
      const plans = await api<PlanDTO[]>(`/api/plans?from=${d[0].date}&to=${d[d.length - 1].date}`);
      setExisting(new Map(plans.filter((p) => p.meal === m).map((p) => [p.date, p])));
      hapticImpact("light");
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };

  useEffect(() => {
    if (isCook) generate("kechki");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isCook) return <div className="page"><p className="error">Haftalik menyu faqat oshpazlar uchun. Rejani oilaning oshpazi tuzadi.</p></div>;

  /** Bitta kunni almashtirish: hafta ichidagi boshqa tanlanganlar chiqmaydi */
  const swap = async (i: number) => {
    if (!days) return;
    try {
      const exclude = days.map((d) => d.dish?.id).filter((x): x is number => !!x);
      const r = await api<PickResponse>("/api/pick", { method: "POST", body: { meals: [meal], exclude } });
      if (r.dish) setDays(days.map((d, k) => (k === i ? { ...d, dish: r.dish } : d)));
      else setError("Almashtirish uchun boshqa ovqat topilmadi");
      hapticImpact("light");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const share = async () => {
    hapticImpact("light");
    let r: ShareResult;
    try {
      r = await shareWeek({ meal });
    } catch {
      r = "error";
    }
    setSaved(null);
    if (r === "shared") setSaved("Ulashildi");
    else if (r === "copied") setSaved("Matn nusxalandi");
    else if (r === "link") setSaved("Ulashish oynasi ochildi");
    else if (r === "error") {
      setError("Ulashib bo'lmadi. Qayta urinib ko'ring.");
      hapticNotify("error");
    }
  };

  const save = async () => {
    if (!days) return;
    setBusy(true);
    setError("");
    try {
      const picks = days.filter((d) => d.dish).map((d) => ({ date: d.date, dishId: d.dish!.id }));
      const r = await api<{ results: { kind: string }[] }>("/api/menu/save", { method: "POST", body: { meal, days: picks } });
      const skipped = r.results.filter((x) => x.kind === "skipped").length;
      setSaved(`✅ ${r.results.length - skipped} kun saqlandi${skipped ? `, ${skipped} kun o'tkazib yuborildi (allaqachon tayyor)` : ""}`);
      hapticNotify("success");
    } catch (e) {
      setError((e as Error).message);
      hapticNotify("error");
    }
    setBusy(false);
  };

  return (
    <div className="page">
      <header className="page-head">
        <h1>📅 Haftalik menyu</h1>
        <p className="muted small">Har kun uchun bittadan ovqat. Istalgan kunni almashtirib, so&apos;ng saqlang.</p>
      </header>

      <div className="chips">
        {MEALS.map((m) => (
          <Chip key={m.key} active={meal === m.key} onClick={() => { setMeal(m.key); generate(m.key); }}>
            {m.emoji} {m.label}
          </Chip>
        ))}
      </div>

      {error && <p className="error">{error}</p>}
      {saved && <p className="notice"><span>{saved}</span></p>}

      {!days && !error && <p className="muted small center" aria-busy="true">Menyu tuzilmoqda…</p>}
      <ul className="list">
        {(days ?? []).map((d, i) => {
          const old = existing.get(d.date);
          const cat = d.dish ? categoryOf(d.dish.category) : null;
          return (
            <li key={d.date} className="week-row">
              <div className="week-day">
                <b>{relativeDayLabel(d.date)}</b>
                <span className="muted small">{weekdayName(d.date)}</span>
              </div>
              <div className="row-main">
                <span className="row-title">{d.dish ? <>{cat?.emoji} {d.dish.name}</> : "Variant topilmadi"}</span>
                <span className="muted small">
                  {d.dish ? `⏱ ${d.dish.cookTime} daq` : ""}
                  {old && ` · ${old.status === "tayyor" ? "✅ tayyor" : `Rejada: ${old.dishName} — almashtiriladi`}`}
                  {d.dish && d.dish.dislikedBy.length > 0 && ` · ⚠️ ${d.dish.dislikedBy.join(", ")} yemaydi`}
                </span>
              </div>
              <button className="icon-btn" aria-label={`${weekdayName(d.date)} uchun boshqa ovqat tanlash`} title="Boshqa ovqat" onClick={() => swap(i)}>
                🔄
              </button>
            </li>
          );
        })}
      </ul>

      <div className="action-row week-actions">
        <button className="btn btn-soft" onClick={() => generate()} disabled={busy}>
          🎲 Qaytadan
        </button>
        <button className="btn btn-soft" onClick={share} disabled={busy}>
          📤 Ulashish
        </button>
      </div>
      <PrimaryAction text="Menyuni saqlash" onClick={save} loading={busy} disabled={!days || days.every((d) => !d.dish)} />
      <p className="muted small center">Saqlangan kunlar o&apos;z kunida «Bosh sahifa»da reja bo&apos;lib ko&apos;rinadi ({relativeDayLabel(dayKey(new Date()))}dan boshlab).</p>
    </div>
  );
}