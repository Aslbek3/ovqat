"use client";
import { useEffect, useMemo, useState } from "react";
import PlanSheet, { type PlanResult } from "./PlanSheet";
import { categoryOf, type DishDTO } from "@/lib/constants";
import { api, normalize } from "@/lib/client";
import { bindTgBackButton, hapticNotify } from "@/lib/telegram";
import type { WishDTO } from "@/lib/types";

/** "Xohlanganlar" ro'yxati + "🙋 Men buni xohlayman" (hamma a'zo). Oshpaz xohlangan ovqatni rejaga qo'sha oladi. */
export default function WishPanel({ canPlan, onPlanned }: { canPlan: boolean; onPlanned?: () => void }) {
  const [wishes, setWishes] = useState<WishDTO[] | null>(null);
  const [picking, setPicking] = useState(false);
  const [planFor, setPlanFor] = useState<WishDTO | null>(null);
  const [error, setError] = useState("");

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
    <section className="group wish-panel">
      <div className="wish-head">
        <h2 className="group-title">🙋 Xohlanganlar</h2>
        <button className="mini-btn wish-add" onClick={() => setPicking(true)}>
          ＋ Men xohlayman
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      {wishes && wishes.length > 0 && (
        <ul className="list">
          {wishes.map((w) => (
            <li key={w.dishId} className="row">
              <span className="row-emoji" aria-hidden>
                {categoryOf(w.category)?.emoji}
              </span>
              <span className="row-main">
                <span className="row-title">{w.dishName}</span>
                <span className="muted small">{w.members.map((m) => m.name).join(", ")} xohlayapti</span>
              </span>
              {canPlan && (
                <button className="mini-btn" onClick={() => setPlanFor(w)}>
                  Rejaga
                </button>
              )}
              {w.mine && (
                <button className="icon-btn" aria-label="So'rovni qaytarib olish" onClick={() => unwish(w.dishId)}>
                  ✕
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {wishes && wishes.length === 0 && <p className="muted small wish-empty">Hozircha so&apos;rov yo&apos;q — xohlagan ovqatingizni qo&apos;shing.</p>}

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
  useEffect(() => bindTgBackButton(true, onClose), [onClose]);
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
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>Nimani xohlaysiz?</h2>
          <button className="icon-btn" aria-label="Yopish" onClick={onClose}>
            ✕
          </button>
        </div>
        <input className="input" type="search" placeholder="🔍 Ovqat nomi…" value={q} autoFocus onChange={(e) => setQ(e.target.value)} aria-label="Qidirish" />
        <ul className="list">
          {list.map((d) => (
            <li key={d.id}>
              <button className="row row-btn" onClick={() => onPick(d.id)}>
                <span className="row-emoji" aria-hidden>
                  {categoryOf(d.category)?.emoji}
                </span>
                <span className="row-main">
                  <span className="row-title">{d.name}</span>
                  <span className="muted small">⏱ {d.cookTime} daq</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        {dishes && list.length === 0 && <p className="muted center pad">Topilmadi</p>}
      </div>
    </div>
  );
}