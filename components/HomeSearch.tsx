"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import PlanSheet from "./PlanSheet";
import { categoryOf, type DishDTO } from "@/lib/constants";
import { api, normalize } from "@/lib/client";
import { CatCircle, MetaRow } from "./ui";

/** Bosh sahifadagi qidiruv: nom yoki masalliq bo'yicha. Natija bosilsa retsept ochiladi; oshpaz rejaga qo'sha oladi. */
export default function HomeSearch({ canPlan, onPlanned, onSheet }: { canPlan: boolean; onPlanned?: () => void; onSheet?: (open: boolean) => void }) {
  const [q, setQ] = useState("");
  const [dishes, setDishes] = useState<DishDTO[] | null>(null);
  const [planFor, setPlanFor] = useState<DishDTO | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    onSheet?.(planFor !== null);
  }, [planFor, onSheet]);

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
    <section className="hm-search">
      <label className="hm-search-box">
        <Search className="ico" aria-hidden />
        <input
          className="input"
          type="search"
          inputMode="search"
          placeholder="Ovqat yoki masalliq qidirish…"
          value={q}
          onFocus={load}
          onChange={(e) => {
            load(); // fokus bo'lmasa ham (masalan, avtotoʻldirish) ro'yxat yuklansin
            setQ(e.target.value);
            setNotice("");
          }}
          aria-label="Qidirish"
        />
      </label>
      {notice && (
        <p className="hm-notice">
          <Check className="ico" aria-hidden /> {notice}
        </p>
      )}
      {q.trim() && dishes && (
        <ul className="flat-list">
          {results.map((d) => (
            <li key={d.id} className="hm-res">
              <Link className="flat-row" href={`/retsept/${d.id}`}>
                <CatCircle emoji={categoryOf(d.category)?.emoji ?? "🍽️"} category={d.category} size={40} />
                <span className="grow">
                  <span className="title hm-res-title">{d.name}</span>
                  <MetaRow time={d.cookTime} servings={d.servings} price={d.priceLevel} />
                </span>
              </Link>
              {canPlan && (
                <button className="hm-sm hm-tonal" onClick={() => setPlanFor(d)}>
                  Rejaga
                </button>
              )}
            </li>
          ))}
          {results.length === 0 && <li className="hm-hint hm-res-empty">Hech narsa topilmadi</li>}
        </ul>
      )}
      {planFor && (
        <PlanSheet
          dish={planFor}
          onClose={() => setPlanFor(null)}
          onSaved={(r) => {
            setPlanFor(null);
            setNotice(`${r.plan.dishName} rejaga qo'shildi`);
            onPlanned?.();
          }}
        />
      )}
    </section>
  );
}
