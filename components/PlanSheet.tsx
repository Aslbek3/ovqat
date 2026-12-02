"use client";
import { useEffect, useState } from "react";
import PrimaryAction from "./PrimaryAction";
import Chip from "./Chip";
import { MEALS, categoryOf, type MealKey } from "@/lib/constants";
import { api } from "@/lib/client";
import { addDays, dayKey, mealNow, relativeDayLabel } from "@/lib/dates";
import { bindTgBackButton } from "@/lib/telegram";
import type { GroupDTO, PlanDTO } from "@/lib/types";
import { useApp } from "./AppProvider";
import ExtrasRows, { EMPTY_EXTRAS, extraIds, extrasOfPlan, type ExtrasValue } from "./ExtrasRows";

export type PlanResult = { plan: PlanDTO; previous: PlanDTO | null; kind: "new" | "changed" };

/** "Rejaga qo'shish": qaysi kun va mahal, kim pishiradi, necha kishi */
export default function PlanSheet({
  dish,
  defaultMeal,
  onClose,
  onSaved,
  initialExtras,
  existing,
}: {
  dish: { id: number; name: string; category: string };
  defaultMeal?: string;
  /** Natija kartasidan kelgan tanlangan qo'shimchalar (bo'lsa qayta taklif qilinmaydi) */
  initialExtras?: ExtrasValue;
  /** Mavjud rejani tahrirlash: qo'shimchalar shundan to'ldiriladi */
  existing?: PlanDTO;
  onClose: () => void;
  onSaved: (r: PlanResult) => void;
}) {
  const { me } = useApp();
  const [today, setToday] = useState("");
  const [date, setDate] = useState("");
  const [meal, setMeal] = useState<MealKey>((defaultMeal as MealKey) || "kechki");
  const [cooks, setCooks] = useState<{ id: number; name: string }[]>([]);
  const [cookId, setCookId] = useState<number | null>(me.me!.id);
  const [people, setPeople] = useState(me.me!.memberCount);
  const [extras, setExtras] = useState<ExtrasValue>(() => (existing ? extrasOfPlan(existing) : (initialExtras ?? EMPTY_EXTRAS)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = dayKey(new Date());
    setToday(t);
    setDate(t);
    if (!defaultMeal) setMeal(mealNow());
    api<GroupDTO>("/api/group")
      .then((g) => setCooks(g.members.filter((m) => m.role === "oshpaz").map((m) => ({ id: m.id, name: m.name }))))
      .catch(() => {});
  }, [defaultMeal]);

  useEffect(() => bindTgBackButton(true, onClose), [onClose]);

  const save = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      onSaved(await api<PlanResult>("/api/plans", { method: "POST", body: { date, meal, dishId: dish.id, cookId, people, ...extraIds(extras) } }));
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const days = today ? [0, 1, 2].map((n) => addDays(today, n)) : [];
  const cat = categoryOf(dish.category);

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>
            {cat?.emoji} {dish.name}
          </h2>
          <button className="icon-btn" aria-label="Yopish" onClick={onClose}>
            ✕
          </button>
        </div>

        <p className="label">Qachon?</p>
        <div className="chips">
          {days.map((d) => (
            <Chip key={d} active={date === d} onClick={() => setDate(d)}>
              {relativeDayLabel(d)}
            </Chip>
          ))}
        </div>

        <p className="label">Mahal</p>
        <div className="chips">
          {MEALS.map((m) => (
            <Chip key={m.key} active={meal === m.key} onClick={() => setMeal(m.key)}>
              {m.emoji} {m.label}
            </Chip>
          ))}
        </div>

        <p className="label">Kim pishiradi?</p>
        <div className="chips">
          {cooks.map((c) => (
            <Chip key={c.id} active={cookId === c.id} onClick={() => setCookId(c.id)}>
              👩‍🍳 {c.id === me.me!.id ? "Men" : c.name}
            </Chip>
          ))}
          <Chip active={cookId === null} onClick={() => setCookId(null)}>
            Belgilanmagan
          </Chip>
        </div>

        <p className="label">Bozorlik uchun kishi soni</p>
        <div className="servings-card">
          <span className="servings-label">👥 {people} kishi</span>
          <div className="stepper">
            <button type="button" aria-label="Kamaytirish" disabled={people <= 1} onClick={() => setPeople(people - 1)}>
              −
            </button>
            <span className="stepper-value">{people}</span>
            <button type="button" aria-label="Ko'paytirish" disabled={people >= 20} onClick={() => setPeople(people + 1)}>
              +
            </button>
          </div>
        </div>

        <p className="label">Dasturxon uchun</p>
        <ExtrasRows value={extras} onChange={setExtras} dishId={dish.id} meal={meal} date={date || undefined} compact autoSuggest={!existing && !initialExtras} />

        {error && <p className="error">{error}</p>}
        <PrimaryAction text="Rejaga qo'shish" onClick={save} loading={busy} disabled={!date} />
      </div>
    </div>
  );
}