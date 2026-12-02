"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import PlanSheet from "./PlanSheet";
import { categoryOf, priceOf, type DishDTO } from "@/lib/constants";
import { api, normalize } from "@/lib/client";

/** Bosh sahifadagi qidiruv: nom yoki masalliq bo'yicha. Natija bosilsa retsept ochiladi; oshpaz rejaga qo'sha oladi. */
export default function HomeSearch({ canPlan, onPlanned }: { canPlan: boolean; onPlanned?: () => void }) {
  const [q, setQ] = useState("");
  const [dishes, setDishes] = useState<DishDTO[] | null>(null);
  const [planFor, setPlanFor] = useState<DishDTO | null>(null);
  const [notice, setNotice] = useState("");

  const load = () => {
    if (!dishes) api<DishDTO[]>("/api/dishes").then(setDishes).catch(() => setDishes([]));
  };

  const results = useMemo(() => {
    const s = normalize(q);
    if (!s || !dishes) return [];
    return dishes
      .filter((d) => normalize(d.name).includes(s) || d.ingredients.some((i) => normalize(i.name).includes(s)))
      .sort((a, b) => Number(normalize(b.name).startsWith(s)) - Number(normalize(a.name).startsWith(s)) || a.name.localeCompare(b.name, "uz"))
      .slice(0, 8);
  }, [q, dishes]);

  return (
    <section className="home-search">
      <input
        className="input"
        type="search"
        inputMode="search"
        placeholder="🔍 Ovqat yoki masalliq qidirish…"
        value={q}
        onFocus={load}
        onChange={(e) => {
          load(); // fokus bo'lmasa ham (masalan, avtotoʻldirish) ro'yxat yuklansin
          setQ(e.target.value);
          setNotice("");
        }}
        aria-label="Qidirish"
      />
      {notice && (
        <p className="notice">
          <span>{notice}</span>
        </p>
      )}
      {q.trim() && dishes && (
        <ul className="list">
          {results.map((d) => (
            <li key={d.id} className="dish-row">
              <Link className="row row-btn" href={`/retsept/${d.id}`}>
                <span className="row-emoji" aria-hidden>
                  {categoryOf(d.category)?.emoji}
                </span>
                <span className="row-main">
                  <span className="row-title">{d.name}</span>
                  <span className="muted small">
                    ⏱ {d.cookTime} daq · 👥 {d.servings} kishi · 💰 {priceOf(d.priceLevel).label}
                  </span>
                </span>
              </Link>
              {canPlan && (
                <button className="mini-btn" onClick={() => setPlanFor(d)}>
                  Rejaga
                </button>
              )}
            </li>
          ))}
          {results.length === 0 && <li className="row muted">Hech narsa topilmadi</li>}
        </ul>
      )}
      {planFor && (
        <PlanSheet
          dish={planFor}
          onClose={() => setPlanFor(null)}
          onSaved={(r) => {
            setPlanFor(null);
            setNotice(`✅ ${r.plan.dishName} rejaga qo'shildi`);
            onPlanned?.();
          }}
        />
      )}
    </section>
  );
}