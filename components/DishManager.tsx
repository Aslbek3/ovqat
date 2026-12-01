"use client";
import { useEffect, useMemo, useState } from "react";
import Chip, { toggle } from "./Chip";
import {
  CATEGORIES,
  MEALS,
  SEASONS,
  categoryOf,
  seasonOf,
  type DishDTO,
  type IngredientDTO,
} from "@/lib/constants";
import { api, normalize } from "@/lib/client";
import { bindTgBackButton, confirmDialog, hapticNotify } from "@/lib/telegram";

type Form = {
  id: number | null;
  name: string;
  category: string;
  meals: string[];
  cookTime: string;
  season: string;
  ingredientIds: number[];
};

const NEW_FORM: Form = { id: null, name: "", category: "", meals: [], cookTime: "30", season: "hamma", ingredientIds: [] };
const MEAL_SHORT: Record<string, string> = { nonushta: "Nonushta", tushlik: "Tushlik", kechki: "Kechki" };

export default function DishManager() {
  const [dishes, setDishes] = useState<DishDTO[] | null>(null);
  const [ingredients, setIngredients] = useState<IngredientDTO[]>([]);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<DishDTO[]>("/api/dishes")
      .then(setDishes)
      .catch((e: Error) => setError(e.message));
    api<IngredientDTO[]>("/api/ingredients").then(setIngredients).catch(() => {});
  }, []);

  // Telegram ichida: forma ochiq bo'lsa "Orqaga" tugmasi formani yopadi
  useEffect(() => bindTgBackButton(form !== null, () => setForm(null)), [form !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    if (!dishes) return [];
    const q = normalize(query);
    if (!q) return dishes;
    return dishes.filter(
      (d) => normalize(d.name).includes(q) || d.ingredients.some((i) => normalize(i.name).includes(q)),
    );
  }, [dishes, query]);

  const openEdit = (d: DishDTO) => {
    setError("");
    setForm({
      id: d.id,
      name: d.name,
      category: d.category,
      meals: [...d.meals],
      cookTime: String(d.cookTime),
      season: d.season,
      ingredientIds: d.ingredients.map((i) => i.id),
    });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || saving) return;
    setSaving(true);
    setError("");
    const body = {
      name: form.name,
      category: form.category,
      meals: form.meals,
      cookTime: Number(form.cookTime),
      season: form.season,
      ingredientIds: form.ingredientIds,
    };
    try {
      const saved = form.id
        ? await api<DishDTO>(`/api/dishes/${form.id}`, { method: "PUT", body })
        : await api<DishDTO>("/api/dishes", { method: "POST", body });
      setDishes((list) =>
        [...(list ?? []).filter((d) => d.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name)),
      );
      setForm(null);
      hapticNotify("success");
    } catch (err) {
      setError((err as Error).message);
      hapticNotify("error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!form?.id) return;
    if (!(await confirmDialog(`"${form.name}" o'chirilsinmi? Tarixdagi yozuvlar saqlanib qoladi.`))) return;
    try {
      await api(`/api/dishes/${form.id}`, { method: "DELETE" });
      setDishes((list) => list?.filter((d) => d.id !== form.id) ?? null);
      setForm(null);
      hapticNotify("success");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="page">
      <header className="page-head row-between">
        <div>
          <h1>📋 Ovqatlar</h1>
          {dishes && <p className="muted small">Jami: {dishes.length} ta</p>}
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setError("");
            setForm({ ...NEW_FORM });
          }}
        >
          + Qo&apos;shish
        </button>
      </header>

      <div className="search">
        <input
          type="search"
          inputMode="search"
          placeholder="🔍 Qidirish: nomi yoki masalliq…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Qidirish"
        />
      </div>

      {error && !form && <p className="error">{error}</p>}
      {!dishes && !error && <p className="muted center pad">Yuklanmoqda…</p>}
      {dishes && filtered.length === 0 && <p className="muted center pad">Hech narsa topilmadi</p>}

      <ul className="list">
        {filtered.map((d) => {
          const cat = categoryOf(d.category);
          const season = d.season !== "hamma" ? seasonOf(d.season) : null;
          return (
            <li key={d.id}>
              <button className="row row-btn" onClick={() => openEdit(d)}>
                <span className="row-emoji" aria-hidden>
                  {cat?.emoji}
                </span>
                <span className="row-main">
                  <span className="row-title">
                    {d.name} {season && <span title={season.label}>{season.emoji}</span>}
                  </span>
                  <span className="muted small">
                    ⏱ {d.cookTime} daq · {d.meals.map((m) => MEAL_SHORT[m]).join(", ")}
                  </span>
                </span>
                <span className="chev muted" aria-hidden>
                  ›
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {form && (
        <div className="sheet-backdrop" onClick={() => setForm(null)}>
          <form className="sheet" onSubmit={save} onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <h2>{form.id ? "Tahrirlash" : "Yangi ovqat"}</h2>
              <button type="button" className="icon-btn" aria-label="Yopish" onClick={() => setForm(null)}>
                ✕
              </button>
            </div>

            <label className="label" htmlFor="dish-name">
              Nomi
            </label>
            <input
              id="dish-name"
              className="input"
              value={form.name}
              maxLength={60}
              placeholder="Masalan: Mastava"
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />

            <p className="label">Turi</p>
            <div className="chips">
              {CATEGORIES.map((c) => (
                <Chip key={c.key} active={form.category === c.key} onClick={() => setForm({ ...form, category: c.key })}>
                  {c.emoji} {c.label}
                </Chip>
              ))}
            </div>

            <p className="label">Mahal (bir nechta bo&apos;lishi mumkin)</p>
            <div className="chips">
              {MEALS.map((m) => (
                <Chip
                  key={m.key}
                  active={form.meals.includes(m.key)}
                  onClick={() => setForm({ ...form, meals: toggle(form.meals, m.key) })}
                >
                  {m.emoji} {m.label}
                </Chip>
              ))}
            </div>

            <label className="label" htmlFor="dish-time">
              Tayyorlash vaqti (daqiqa)
            </label>
            <input
              id="dish-time"
              className="input"
              type="number"
              inputMode="numeric"
              min={1}
              max={600}
              value={form.cookTime}
              onChange={(e) => setForm({ ...form, cookTime: e.target.value })}
              required
            />

            <p className="label">Mavsum</p>
            <div className="chips">
              {SEASONS.map((s) => (
                <Chip key={s.key} active={form.season === s.key} onClick={() => setForm({ ...form, season: s.key })}>
                  {s.emoji} {s.label}
                </Chip>
              ))}
            </div>

            <p className="label">Asosiy masalliqlar</p>
            <div className="chips">
              {ingredients.map((i) => (
                <Chip
                  key={i.id}
                  active={form.ingredientIds.includes(i.id)}
                  onClick={() => setForm({ ...form, ingredientIds: toggle(form.ingredientIds, i.id) })}
                >
                  {i.emoji} {i.name}
                </Chip>
              ))}
            </div>

            {error && <p className="error">{error}</p>}

            <div className="sheet-actions">
              <button type="submit" className="btn btn-primary btn-xl" disabled={saving}>
                {saving ? "Saqlanmoqda…" : "Saqlash"}
              </button>
              {form.id && (
                <button type="button" className="btn btn-danger" onClick={remove}>
                  O&apos;chirish
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
