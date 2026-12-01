"use client";
import { useEffect, useMemo, useState } from "react";
import Chip, { toggle } from "./Chip";
import RecipeEditor, { fromEditRecipe, toEditRecipe, type EditRecipe } from "./RecipeEditor";
import { ListSkeleton, Skel } from "./Skeleton";
import { CATEGORIES, MEALS, SEASONS, categoryOf, seasonOf, type DishDTO, type IngredientDTO, type RecipeDTO } from "@/lib/constants";
import { api, normalize } from "@/lib/client";
import { bindTgBackButton, confirmDialog, hapticImpact, hapticNotify } from "@/lib/telegram";

type Form = {
  id: number | null;
  name: string;
  category: string;
  meals: string[];
  cookTime: string;
  season: string;
  ingredientIds: number[];
  isFavorite: boolean;
  isHidden: boolean;
  isVerified: boolean;
};

type Tab = "all" | "fav" | "hidden";

const NEW_FORM: Form = {
  id: null,
  name: "",
  category: "",
  meals: [],
  cookTime: "30",
  season: "hamma",
  ingredientIds: [],
  isFavorite: false,
  isHidden: false,
  isVerified: false,
};
const MEAL_SHORT: Record<string, string> = { nonushta: "Nonushta", tushlik: "Tushlik", kechki: "Kechki" };

export default function DishManager() {
  const [dishes, setDishes] = useState<DishDTO[] | null>(null);
  const [ingredients, setIngredients] = useState<IngredientDTO[]>([]);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [sheetTab, setSheetTab] = useState<"main" | "recipe">("main");
  /** null = yuklanmoqda */
  const [recipe, setRecipe] = useState<EditRecipe | null>(null);

  useEffect(() => {
    api<DishDTO[]>("/api/dishes")
      .then(setDishes)
      .catch((e: Error) => setError(e.message));
    api<IngredientDTO[]>("/api/ingredients").then(setIngredients).catch(() => {});
  }, []);

  // Telegram ichida: forma ochiq bo'lsa "Orqaga" tugmasi formani yopadi
  const formOpen = form !== null;
  useEffect(() => bindTgBackButton(formOpen, () => setForm(null)), [formOpen]);

  const counts = useMemo(
    () => ({
      all: dishes?.length ?? 0,
      fav: dishes?.filter((d) => d.isFavorite).length ?? 0,
      hidden: dishes?.filter((d) => d.isHidden).length ?? 0,
    }),
    [dishes],
  );

  const filtered = useMemo(() => {
    if (!dishes) return [];
    const q = normalize(query);
    return dishes.filter((d) => {
      if (tab === "fav" && !d.isFavorite) return false;
      if (tab === "hidden" && !d.isHidden) return false;
      if (!q) return true;
      return normalize(d.name).includes(q) || d.ingredients.some((i) => normalize(i.name).includes(q));
    });
  }, [dishes, query, tab]);

  const replaceDish = (saved: DishDTO) =>
    setDishes((list) => [...(list ?? []).filter((d) => d.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name)));

  const patch = async (d: DishDTO, flags: Partial<Pick<DishDTO, "isFavorite" | "isHidden">>) => {
    replaceDish({ ...d, ...flags });
    hapticImpact("light");
    try {
      replaceDish(await api<DishDTO>(`/api/dishes/${d.id}`, { method: "PATCH", body: flags }));
    } catch (e) {
      replaceDish(d);
      setError((e as Error).message);
    }
  };

  const openNew = () => {
    setError("");
    setSheetTab("main");
    setRecipe(toEditRecipe(null));
    setForm({ ...NEW_FORM });
  };

  const openEdit = (d: DishDTO) => {
    setError("");
    setSheetTab("main");
    setRecipe(null);
    api<RecipeDTO>(`/api/recipes/${d.id}`)
      .then((r) => setRecipe(toEditRecipe(r)))
      .catch((e: Error) => setError(e.message));
    setForm({
      id: d.id,
      name: d.name,
      category: d.category,
      meals: [...d.meals],
      cookTime: String(d.cookTime),
      season: d.season,
      ingredientIds: d.ingredients.map((i) => i.id),
      isFavorite: d.isFavorite,
      isHidden: d.isHidden,
      isVerified: d.isVerified,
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
      isFavorite: form.isFavorite,
      isHidden: form.isHidden,
      isVerified: form.isVerified,
    };
    try {
      const saved = form.id
        ? await api<DishDTO>(`/api/dishes/${form.id}`, { method: "PUT", body })
        : await api<DishDTO>("/api/dishes", { method: "POST", body });
      replaceDish(saved);
      // Retsept yuklangan bo'lsa — u ham saqlanadi
      if (recipe) {
        try {
          await api(`/api/recipes/${saved.id}`, { method: "PUT", body: fromEditRecipe(recipe) });
        } catch (err) {
          setForm({ ...form, id: saved.id });
          setSheetTab("recipe");
          throw new Error(`Ovqat saqlandi, lekin retseptda xato: ${(err as Error).message}`);
        }
      }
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
          {dishes ? <p className="muted small">Jami: {dishes.length} ta</p> : <Skel w={70} h={13} />}
        </div>
        <button
          className="btn btn-primary"
          onClick={openNew}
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
        <div className="segments" role="tablist">
          {(
            [
              ["all", "Hammasi", counts.all],
              ["fav", "❤️ Sevimli", counts.fav],
              ["hidden", "🚫 Yashirilgan", counts.hidden],
            ] as const
          ).map(([key, label, n]) => (
            <button key={key} role="tab" aria-selected={tab === key} className={`segment${tab === key ? " active" : ""}`} onClick={() => setTab(key)}>
              {label} {dishes && <span className="muted">{n}</span>}
            </button>
          ))}
        </div>
      </div>

      {error && !form && <p className="error">{error}</p>}
      {!dishes && !error && <ListSkeleton rows={8} />}

      {dishes && filtered.length === 0 && (
        <div className="empty-state">
          <div className="empty-illus" aria-hidden>
            {query ? "🔍" : tab === "fav" ? "❤️" : tab === "hidden" ? "🙈" : "📋"}
          </div>
          <p className="stage-title">
            {query ? "Hech narsa topilmadi" : tab === "fav" ? "Sevimlilar hali yo'q" : tab === "hidden" ? "Yashirilgan ovqat yo'q" : "Ro'yxat bo'sh"}
          </p>
          <p className="muted">
            {query
              ? "Boshqa so'z bilan qidirib ko'ring"
              : tab === "fav"
                ? "Bosh sahifada kartadagi 🤍 ni bosing — shu yerda paydo bo'ladi"
                : tab === "hidden"
                  ? "Kartadagi 🚫 bosilgan ovqatlar shu yerda — ularni qaytarish mumkin"
                  : "“+ Qo'shish” bilan birinchi ovqatni qo'shing"}
          </p>
        </div>
      )}

      <ul className="list">
        {filtered.map((d) => {
          const cat = categoryOf(d.category);
          const season = d.season !== "hamma" ? seasonOf(d.season) : null;
          return (
            <li key={d.id} className={`dish-row${d.isHidden ? " is-hidden" : ""}`}>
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
              </button>
              {d.isHidden ? (
                <button className="mini-btn" onClick={() => patch(d, { isHidden: false })}>
                  Qaytarish
                </button>
              ) : (
                <button
                  className="icon-btn"
                  aria-pressed={d.isFavorite}
                  aria-label={d.isFavorite ? "Sevimlilardan olib tashlash" : "Sevimlilarga qo'shish"}
                  onClick={() => patch(d, { isFavorite: !d.isFavorite })}
                >
                  {d.isFavorite ? "❤️" : "🤍"}
                </button>
              )}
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

            <div className="segments sheet-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={sheetTab === "main"} className={`segment${sheetTab === "main" ? " active" : ""}`} onClick={() => setSheetTab("main")}>
                Asosiy
              </button>
              <button type="button" role="tab" aria-selected={sheetTab === "recipe"} className={`segment${sheetTab === "recipe" ? " active" : ""}`} onClick={() => setSheetTab("recipe")}>
                📖 Retsept
              </button>
            </div>

            {sheetTab === "recipe" && (
              <>
                {recipe ? <RecipeEditor value={recipe} onChange={setRecipe} /> : <ListSkeleton rows={5} emoji={false} />}
                <div className="chips">
                  <Chip active={form.isVerified} onClick={() => setForm({ ...form, isVerified: !form.isVerified })}>
                    ✅ Retsept tekshirilgan
                  </Chip>
                </div>
              </>
            )}

            {sheetTab === "main" && (
              <>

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
                <Chip key={m.key} active={form.meals.includes(m.key)} onClick={() => setForm({ ...form, meals: toggle(form.meals, m.key) })}>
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

            <p className="label">Belgilar</p>
            <div className="chips">
              <Chip active={form.isFavorite} onClick={() => setForm({ ...form, isFavorite: !form.isFavorite, isHidden: false })}>
                ❤️ Sevimli
              </Chip>
              <Chip active={form.isHidden} onClick={() => setForm({ ...form, isHidden: !form.isHidden, isFavorite: false })}>
                🚫 Yoqmaydi (chiqmasin)
              </Chip>
            </div>
              </>
            )}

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
