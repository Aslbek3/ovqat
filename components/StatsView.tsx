"use client";
import { useEffect, useState } from "react";
import { ListSkeleton } from "./Skeleton";
import { categoryOf } from "@/lib/constants";
import { api } from "@/lib/client";
import { monthKey } from "@/lib/dates";
import type { StatsDTO } from "@/lib/types";

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const shift = (ym: string, d: number) => {
  const [y, m] = ym.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + d, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
};

/** Oddiy CSS bar'lar — og'ir kutubxonasiz */
function Bars({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="bars">
      {rows.map((r) => (
        <li key={r.label}>
          <span className="bar-label">{r.label}</span>
          <span className="bar-track">
            <span className="bar-fill" style={{ transform: `scaleX(${r.value / max})` }} />
          </span>
          <b className="bar-val">{r.value}</b>
        </li>
      ))}
    </ul>
  );
}

export default function StatsView() {
  const [month, setMonth] = useState("");
  const [now, setNow] = useState("");
  const [data, setData] = useState<StatsDTO | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const m = monthKey(new Date());
    setNow(m);
    setMonth(m);
  }, []);
  useEffect(() => {
    if (!month) return;
    setData(null);
    setError("");
    api<StatsDTO>(`/api/stats?month=${month}`)
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, [month]);

  const [y, m] = (month || "2000-01").split("-").map(Number);
  return (
    <div className="page">
      <header className="page-head row-between">
        <h1>📊 Statistika</h1>
        <div className="month-nav">
          <button className="icon-btn" aria-label="Oldingi oy" onClick={() => setMonth(shift(month, -1))}>‹</button>
          <b>{MONTHS[m - 1]} {y}</b>
          <button className="icon-btn" aria-label="Keyingi oy" disabled={month >= now} onClick={() => setMonth(shift(month, 1))}>›</button>
        </div>
      </header>
      {error && <p className="error">{error}</p>}
      {!data && !error && <ListSkeleton rows={5} emoji={false} />}
      {data && data.total === 0 && (
        <div className="empty-state">
          <div className="empty-illus" aria-hidden>📊</div>
          <p className="stage-title">Bu oyda ma&apos;lumot yo&apos;q</p>
          <p className="muted">«Ovqat tayyor» bosilgan taomlar shu yerda hisoblanadi.</p>
        </div>
      )}
      {data && data.total > 0 && (
        <>
          <section className="servings-card"><span className="servings-label">Jami pishirilgan</span><b className="stat-big">{data.total}</b></section>
          <section className="group"><h2 className="group-title">Eng ko&apos;p qilinganlar</h2><div className="panel pad-in"><Bars rows={data.topDishes.map((d) => ({ label: d.name, value: d.count }))} /></div></section>
          <section className="group"><h2 className="group-title">Turlar bo&apos;yicha</h2><div className="panel pad-in"><Bars rows={data.categories.map((c) => ({ label: `${categoryOf(c.category)?.emoji ?? "🍽️"} ${categoryOf(c.category)?.label ?? "Boshqa"}`, value: c.count }))} /></div></section>
          <section className="group"><h2 className="group-title">Kim necha marta pishirgan</h2><div className="panel pad-in"><Bars rows={data.cooks.map((c) => ({ label: `👩‍🍳 ${c.name}`, value: c.count }))} /></div></section>
          {data.mostLiked.length > 0 && (
            <section className="group"><h2 className="group-title">Eng ko&apos;p 👍 olgan</h2><div className="panel pad-in"><Bars rows={data.mostLiked.map((d) => ({ label: d.name, value: d.ups }))} /></div></section>
          )}
        </>
      )}
    </div>
  );
}