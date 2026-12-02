"use client";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { catClass } from "./ui";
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
function Bars({ rows }: { rows: { label: string; value: number; category?: string | null }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="ls-bars">
      {rows.map((r) => (
        <li key={r.label} className={r.category ? catClass(r.category) : undefined}>
          <div className="ls-bar-top">
            <span className="ls-bar-label">{r.label}</span>
            <span className="ls-bar-val">{r.value}</span>
          </div>
          <span className="ls-track">
            <span className={`ls-fill${r.category ? " cat" : ""}`} style={{ transform: `scaleX(${r.value / max})` }} />
          </span>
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
    api<StatsDTO>(`/api/stats?month=${month}`)
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, [month]);

  const [y, m] = (month || "2000-01").split("-").map(Number);
  return (
    <div className="page">
      <header className="ls-head">
        <h1>Statistika</h1>
        <div className="ls-month">
          <button className="iconbtn" aria-label="Oldingi oy" onClick={() => setMonth(shift(month, -1))}><ChevronLeft className="ico" aria-hidden /></button>
          <b>{MONTHS[m - 1]} {y}</b>
          <button className="iconbtn" aria-label="Keyingi oy" disabled={month >= now} onClick={() => setMonth(shift(month, 1))}><ChevronRight className="ico" aria-hidden /></button>
        </div>
      </header>
      {error && <p className="ls-error">{error}</p>}
      {!data && !error && <ListSkeleton rows={5} emoji={false} />}
      {data && data.total === 0 && (
        <p className="ls-empty">Bu oyda ma&apos;lumot yo&apos;q. «Ovqat tayyor» bosilgan taomlar shu yerda hisoblanadi.</p>
      )}
      {data && data.total > 0 && (
        <>
          <section className="ls-total"><span className="ls-eyebrow">Jami pishirilgan</span><b className="ls-big">{data.total}</b></section>
          <section className="ls-section"><h2 className="ls-eyebrow">Eng ko&apos;p qilinganlar</h2><div><Bars rows={data.topDishes.map((d) => ({ label: d.name, value: d.count }))} /></div></section>
          <section className="ls-section"><h2 className="ls-eyebrow">Turlar bo&apos;yicha</h2><div><Bars rows={data.categories.map((c) => ({ label: categoryOf(c.category)?.label ?? "Boshqa", value: c.count, category: c.category }))} /></div></section>
          <section className="ls-section"><h2 className="ls-eyebrow">Kim necha marta pishirgan</h2><div><Bars rows={data.cooks.map((c) => ({ label: c.name, value: c.count }))} /></div></section>
          {data.mostLiked.length > 0 && (
            <section className="ls-section"><h2 className="ls-eyebrow">Eng ko&apos;p ovoz olgan</h2><div><Bars rows={data.mostLiked.map((d) => ({ label: d.name, value: d.ups }))} /></div></section>
          )}
        </>
      )}
    </div>
  );
}