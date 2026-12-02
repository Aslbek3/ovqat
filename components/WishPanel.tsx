"use client";
import { useEffect, useMemo, useState } from "react";
import { Hand, Search, X } from "lucide-react";
import PlanSheet, { type PlanResult } from "./PlanSheet";
import { categoryOf, type DishDTO } from "@/lib/constants";
import { api, normalize } from "@/lib/client";
import { hapticNotify } from "@/lib/telegram";
import type { WishDTO } from "@/lib/types";
import { CatCircle, MetaRow } from "./ui";

/** "Xohlanganlar" ro'yxati (bo'lsa) + "Men buni xohlayman" (hamma a'zo). Oshpaz xohlangan ovqatni rejaga qo'sha oladi. */
export default function WishPanel({ canPlan, onPlanned, onSheet }: { canPlan: boolean; onPlanned?: () => void; onSheet?: (open: boolean) => void }) {
  const [wishes, setWishes] = useState<WishDTO[] | null>(null);
  const [picking, setPicking] = useState(false);
  const [planFor, setPlanFor] = useState<WishDTO | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    onSheet?.(picking || planFor !== null);
  }, [picking, planFor, onSheet]);

  const load = () =>
    api<WishDTO[]>("/api/wishes")
      .then(setWishes)
      .catch((e: Error) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const wish = async (dishId: number) => {
    try {
      setWishes(await api<WishDTO[]>("/api/wishes", { method: "POST", body: { dishId } }));
      hapticNotify("success");
      setPicking(false);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const unwish = async (dishId: number) => {
    try {
      setWishes(await api<WishDTO[]>("/api/wishes", { method: "DELETE", body: { dishId } }));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <section className="hm-wish">
      {error && <p className="error">{error}</p>}
      {wishes && wishes.length > 0 && (
        <>
          <h2 className="hm-eyebrow hm-wish-title">Xohlanganlar</h2>
          <ul className="flat-list">
            {wishes.map((w) => (
              <li key={w.dishId} className="hm-res">
                <div className="flat-row">
                  <CatCircle emoji={categoryOf(w.category)?.emoji ?? "🍽️"} category={w.category} size={40} />
                  <span className="grow">
                    <span className="title hm-res-title">{w.dishName}</span>
                    <span className="hm-hint">{w.members.map((m) => m.name).join(", ")} xohlayapti</span>
                  </span>
                </div>
                {canPlan && (
                  <button className="hm-sm hm-tonal" onClick={() => setPlanFor(w)}>
                    Rejaga
                  </button>
                )}
                {w.mine && (
                  <button className="iconbtn" aria-label="So'rovni qaytarib olish" onClick={() => unwish(w.dishId)}>
                    <X className="ico" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <button className="hm-textbtn" onClick={() => setPicking(true)}>
        <Hand className="ico" aria-hidden /> Men buni xohlayman
      </button>

      {picking && <DishPicker onPick={wish} onClose={() => setPicking(false)} />}
      {planFor && (
        <PlanSheet
          dish={{ id: planFor.dishId, name: planFor.dishName, category: planFor.category }}
          onClose={() => setPlanFor(null)}
          onSaved={(_r: PlanResult) => {
            setPlanFor(null);
            onPlanned?.();
            load();
          }}
        />
      )}
    </section>
  );
}

function DishPicker({ onPick, onClose }: { onPick: (id: number) => void; onClose: () => void }) {
  const [dishes, setDishes] = useState<DishDTO[] | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    api<DishDTO[]>("/api/dishes")
      .then(setDishes)
      .catch(() => setDishes([]));
  }, []);
  const list = useMemo(() => {
    const s = normalize(q);
    return (dishes ?? []).filter((d) => !s || normalize(d.name).includes(s)).slice(0, 60);
  }, [dishes, q]);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet hm-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>Nimani xohlaysiz?</h2>
          <button className="iconbtn" aria-label="Yopish" onClick={onClose}>
            <X className="ico" />
          </button>
        </div>
        <label className="hm-search-box">
          <Search className="ico" aria-hidden />
          <input className="input" type="search" placeholder="Ovqat nomi…" value={q} autoFocus onChange={(e) => setQ(e.target.value)} aria-label="Qidirish" />
        </label>
        <ul className="flat-list">
          {list.map((d) => (
            <li key={d.id}>
              <button className="flat-row" onClick={() => onPick(d.id)}>
                <CatCircle emoji={categoryOf(d.category)?.emoji ?? "🍽️"} category={d.category} size={40} />
                <span className="grow">
                  <span className="title hm-res-title">{d.name}</span>
                  <MetaRow time={d.cookTime} />
                </span>
              </button>
            </li>
          ))}
        </ul>
        {dishes && list.length === 0 && <p className="hm-hint hm-center">Topilmadi</p>}
      </div>
    </div>
  );
}
