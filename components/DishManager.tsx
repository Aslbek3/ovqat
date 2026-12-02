"use client";
import Link from "next/link";
import { BookOpen, FolderCog, Heart, Moon, Plus, Search, Sun, Sunrise, Undo2, X, ClipboardList, Check } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import Chip, { toggle } from "./Chip";
import RecipeEditor, { fromEditRecipe, toEditRecipe, type EditRecipe } from "./RecipeEditor";
import { ListSkeleton, Skel } from "./Skeleton";
import { useApp } from "./AppProvider";
import { CatCircle, MetaRow, catClass } from "./ui";
import { CATEGORIES, MEALS, PRICES, SEASONS, categoryOf, seasonOf, type DishDTO, type IngredientDTO, type RecipeDTO } from "@/lib/constants";
import { api, normalize } from "@/lib/client";
import { bindTgBackButton, confirmDialog, hapticImpact, hapticNotify } from "@/lib/telegram";

type Form = { id: number | null; name: string; category: string; meals: string[]; cookTime: string; season: string; ingredientIds: number[]; priceLevel: number; isVerified: boolean; hasOverride: boolean };
type Tab = "all" | "fav" | "hidden";

const NEW_FORM: Form = { id: null, name: "", category: "", meals: [], cookTime: "30", season: "hamma", ingredientIds: [], priceLevel: 2, isVerified: false, hasOverride: false };
const MEAL_SHORT: Record<string, string> = { nonushta: "Nonushta", tushlik: "Tushlik", kechki: "Kechki" };
const MEAL_ICON: Record<string, typeof Sun> = { nonushta: Sunrise, tushlik: Sun, kechki: Moon };

/**
 * Ovqatlar ro'yxati.
 *  scope="group": oshpaz oilaning o'z taomlarini to'liq, katalog taomlarining esa faqat RETSEPTINI tahrirlaydi
 *                 (shu oila uchun nusxa yaratiladi); a'zo faqat ko'radi va ❤️/🚫 belgilaydi.
 *  scope="catalog": SUPERADMIN umumiy katalogni tahrirlaydi.
 */
export default function DishManager({ scope = "group" }: { scope?: "group" | "catalog" }) {
  const { isCook } = useApp();
  const catalog = scope === "catalog";
  const canEdit = catalog || isCook;
  const q = catalog ? "?scope=catalog" : "";

  const [dishes, setDishes] = useState<DishDTO[] | null>(null);
  const [ingredients, setIngredients] = useState<IngredientDTO[]>([]);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [form, setForm] = useState<Form | null>(null);
  const [baseEditable, setBaseEditable] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [sheetTab, setSheetTab] = useState<"main" | "recipe">("main");
  const [recipe, setRecipe] = useState<EditRecipe | null>(null);

  useEffect(() => {
    api<DishDTO[]>(`/api/dishes${q}`).then(setDishes).catch((e: Error) => setError(e.message));
    api<IngredientDTO[]>("/api/ingredients").then(setIngredients).catch(() => {});
  }, [q]);

  const formOpen = form !== null;
  useEffect(() => bindTgBackButton(formOpen, () => setForm(null)), [formOpen]);

  const counts = useMemo(() => ({ all: dishes?.length ?? 0, fav: dishes?.filter((d) => d.isFavorite).length ?? 0, hidden: dishes?.filter((d) => d.isHidden).length ?? 0 }), [dishes]);
  const filtered = useMemo(() => {
    const s = normalize(query);
    return (dishes ?? []).filter((d) => {
      if (tab === "fav" && !d.isFavorite) return false;
      if (tab === "hidden" && !d.isHidden) return false;
      return !s || normalize(d.name).includes(s) || d.ingredients.some((i) => normalize(i.name).includes(s));
    });
  }, [dishes, query, tab]);

  const replaceDish = (saved: DishDTO) => setDishes((list) => [...(list ?? []).filter((d) => d.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name)));

  const patch = async (d: DishDTO, flags: Partial<Pick<DishDTO, "isFavorite" | "isHidden">>) => {
    replaceDish({ ...d, ...flags, ...(flags.isFavorite ? { isHidden: false } : {}), ...(flags.isHidden ? { isFavorite: false } : {}) });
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
    setBaseEditable(true);
    setRecipe(toEditRecipe(null));
    setForm({ ...NEW_FORM });
  };

  const openEdit = (d: DishDTO) => {
    setError("");
    setSheetTab(catalog || d.isOwn ? "main" : "recipe");
    setBaseEditable(catalog || d.isOwn);
    setRecipe(null);
    api<RecipeDTO>(`/api/recipes/${d.id}${q}`).then((r) => setRecipe(toEditRecipe(r))).catch((e: Error) => setError(e.message));
    setForm({ id: d.id, name: d.name, category: d.category, meals: [...d.meals], cookTime: String(d.cookTime), season: d.season, ingredientIds: d.ingredients.map((i) => i.id), priceLevel: d.priceLevel, isVerified: d.isVerified, hasOverride: d.hasOverride });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || saving) return;
    setSaving(true);
    setError("");
    try {
      let dish: DishDTO | undefined = dishes?.find((d) => d.id === form.id);
      if (baseEditable) {
        const body = { name: form.name, category: form.category, meals: form.meals, cookTime: Number(form.cookTime), season: form.season, ingredientIds: form.ingredientIds, priceLevel: form.priceLevel };
        dish = form.id ? await api<DishDTO>(`/api/dishes/${form.id}${q}`, { method: "PUT", body }) : await api<DishDTO>(`/api/dishes${q}`, { method: "POST", body });
      }
      if (!dish) throw new Error("Ovqat topilmadi");
      let hasOverride = dish.hasOverride;
      if (recipe) {
        try {
          const r = await api<RecipeDTO>(`/api/recipes/${dish.id}${q}`, { method: "PUT", body: fromEditRecipe(recipe) });
          hasOverride = r.isOverride;
        } catch (err) {
          replaceDish(dish);
          setForm({ ...form, id: dish.id });
          setSheetTab("recipe");
          throw new Error(`Ovqat saqlandi, lekin retseptda xato: ${(err as Error).message}`);
        }
      }
      replaceDish({ ...dish, hasOverride });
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
      await api(`/api/dishes/${form.id}${q}`, { method: "DELETE" });
      setDishes((list) => list?.filter((d) => d.id !== form.id) ?? null);
      setForm(null);
      hapticNotify("success");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const revert = useCallback(async () => {
    if (!form?.id) return;
    if (!(await confirmDialog("Oilangizning o'zgartirgan retsepti o'chirilib, asl retsept qaytariladi. Davom etasizmi?"))) return;
    try {
      const r = await api<RecipeDTO>(`/api/recipes/${form.id}`, { method: "DELETE" });
      setRecipe(toEditRecipe(r));
      setForm((f) => (f ? { ...f, hasOverride: false } : f));
      setDishes((list) => list?.map((d) => (d.id === form.id ? { ...d, hasOverride: false } : d)) ?? null);
      hapticNotify("success");
    } catch (err) {
      setError((err as Error).message);
    }
  }, [form?.id]);

  const setVerified = async (value: boolean) => {
    if (!form?.id) return;
    setForm({ ...form, isVerified: value });
    try {
      await api(`/api/dishes/${form.id}`, { method: "PATCH", body: { isVerified: value } });
      setDishes((list) => list?.map((d) => (d.id === form.id ? { ...d, isVerified: value } : d)) ?? null);
    } catch (err) {
      setForm({ ...form, isVerified: !value });
      setError((err as Error).message);
    }
  };

  return (
    <div className="page">
      <header className="page-head row-between">
        <div>
          <h1 className="rc-page-title">
            {catalog ? <FolderCog className="ico" aria-hidden /> : <ClipboardList className="ico" aria-hidden />}
            {catalog ? "Asosiy katalog" : "Ovqatlar"}
          </h1>
          {dishes ? <p className="muted small">Jami: {dishes.length} ta</p> : <Skel w={70} h={13} />}
        </div>
        {canEdit && (
          <button className="btn btn-primary rc-add-dish" onClick={openNew}>
            <Plus className="ico" aria-hidden /> Qo&apos;shish
          </button>
        )}
      </header>

      <div className="search rc-search">
        <label className="rc-search-field">
          <Search className="ico" aria-hidden />
          <input type="search" inputMode="search" placeholder="Qidirish: nomi yoki masalliq…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Qidirish" />
        </label>
        {!catalog && (
          <div className="segments" role="tablist">
            {([["all", "Hammasi", counts.all], ["fav", "Sevimli", counts.fav], ["hidden", "Yemayman", counts.hidden]] as const).map(([key, label, n]) => (
              <button key={key} role="tab" aria-selected={tab === key} className={`segment${tab === key ? " active" : ""}`} onClick={() => setTab(key)}>
                {label} {dishes && <span className="muted">{n}</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && !form && <p className="error">{error}</p>}
      {!dishes && !error && <ListSkeleton rows={8} />}
      {dishes && filtered.length === 0 && (
        <p className="rc-hint">
          {query ? "Hech narsa topilmadi. Boshqa so'z bilan qidirib ko'ring" : tab === "fav" ? "Sevimlilar hali yo'q. Ro'yxatdagi yurakchani bosing — bu faqat sizning belgingiz" : tab === "hidden" ? "Yemaydiganlar yo'q" : "Ro'yxat bo'sh. “Qo'shish” bilan birinchi ovqatni qo'shing"}
        </p>
      )}

      <ul className="flat-list">
        {filtered.map((d) => {
          const cat = categoryOf(d.category);
          const season = d.season !== "hamma" ? seasonOf(d.season) : null;
          const body = (
            <>
              <CatCircle emoji={cat?.emoji ?? ""} category={d.category} size={36} />
              <span className="grow">
                <span className="rc-dish-name">
                  {d.name}
                  {season && <span className="rc-tag">{season.label}</span>}
                  {d.isOwn && <span className="rc-tag">o&apos;zimizniki</span>}
                  {d.hasOverride && <span className="rc-tag">o&apos;zgartirilgan</span>}
                </span>
                <MetaRow time={d.cookTime} price={d.priceLevel} />
              </span>
            </>
          );
          return (
            <li key={d.id} className={`rc-dish-row${d.isHidden ? " is-hidden" : ""}`}>
              {canEdit ? (
                <button className="flat-row rc-dish-main" onClick={() => openEdit(d)}>{body}</button>
              ) : (
                <Link className="flat-row rc-dish-main" href={`/retsept/${d.id}`}>{body}</Link>
              )}
              {!catalog &&
                (d.isHidden ? (
                  <button className="rc-text-btn" onClick={() => patch(d, { isHidden: false })}>Qaytarish</button>
                ) : (
                  <button className={`iconbtn rc-fav${d.isFavorite ? " on" : ""}`} aria-pressed={d.isFavorite} aria-label={d.isFavorite ? "Sevimlilardan olib tashlash" : "Sevimlilarga qo'shish"} onClick={() => patch(d, { isFavorite: !d.isFavorite })}>
                    <Heart className="ico" fill={d.isFavorite ? "currentColor" : "none"} />
                  </button>
                ))}
            </li>
          );
        })}
      </ul>

      {form && (
        <div className="sheet-backdrop" onClick={() => setForm(null)}>
          <form className="sheet" onSubmit={save} onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <h2>{form.id ? (baseEditable ? "Tahrirlash" : form.name) : "Yangi ovqat"}</h2>
              <button type="button" className="iconbtn" aria-label="Yopish" onClick={() => setForm(null)}><X className="ico" /></button>
            </div>

            {baseEditable && (
              <div className="segments sheet-tabs" role="tablist">
                <button type="button" role="tab" aria-selected={sheetTab === "main"} className={`segment${sheetTab === "main" ? " active" : ""}`} onClick={() => setSheetTab("main")}>Asosiy</button>
                <button type="button" role="tab" aria-selected={sheetTab === "recipe"} className={`segment${sheetTab === "recipe" ? " active" : ""}`} onClick={() => setSheetTab("recipe")}><BookOpen className="ico" aria-hidden /> Retsept</button>
              </div>
            )}

            {sheetTab === "recipe" && (
              <>
                {!baseEditable && <p className="notice"><span>Bu umumiy katalog taomi. Retseptni o&apos;zgartirsangiz, faqat sizning oilangiz uchun nusxa saqlanadi — asl retsept o&apos;zgarmaydi.</span></p>}
                {recipe ? <RecipeEditor value={recipe} onChange={setRecipe} /> : <ListSkeleton rows={5} emoji={false} />}
                {!catalog && form.id && (
                  <div className="chips">
                    <Chip active={form.isVerified} onClick={() => setVerified(!form.isVerified)}><Check className="ico" aria-hidden /> Retsept tekshirilgan</Chip>
                    {form.hasOverride && <button type="button" className="rc-text-btn" onClick={revert}><Undo2 className="ico" aria-hidden /> Asl retseptga qaytarish</button>}
                  </div>
                )}
              </>
            )}

            {baseEditable && sheetTab === "main" && (
              <>
                <label className="label" htmlFor="dish-name">Nomi</label>
                <input id="dish-name" className="input" value={form.name} maxLength={60} placeholder="Masalan: Mastava" onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                <p className="rc-eyebrow">Turi</p>
                <div className="chips">
                  {CATEGORIES.map((c) => <Chip key={c.key} active={form.category === c.key} onClick={() => setForm({ ...form, category: c.key })}><span className={`rc-dot ${catClass(c.key)}`} aria-hidden />{c.label}</Chip>)}
                </div>
                <p className="rc-eyebrow">Mahal (bir nechta bo&apos;lishi mumkin)</p>
                <div className="chips">
                  {MEALS.map((m) => <Chip key={m.key} active={form.meals.includes(m.key)} onClick={() => setForm({ ...form, meals: toggle(form.meals, m.key) })}>{(() => { const I = MEAL_ICON[m.key]; return I ? <I className="ico" aria-hidden /> : null; })()}{m.label}</Chip>)}
                </div>
                <label className="label" htmlFor="dish-time">Tayyorlash vaqti (daqiqa)</label>
                <input id="dish-time" className="input" type="number" inputMode="numeric" min={1} max={600} value={form.cookTime} onChange={(e) => setForm({ ...form, cookTime: e.target.value })} required />
                <p className="rc-eyebrow">Mavsum</p>
                <div className="chips">
                  {SEASONS.map((s) => <Chip key={s.key} active={form.season === s.key} onClick={() => setForm({ ...form, season: s.key })}>{s.label}</Chip>)}
                </div>
                <p className="rc-eyebrow">Narx darajasi</p>
                <div className="chips">
                  {PRICES.map((p) => <Chip key={p.level} active={form.priceLevel === p.level} onClick={() => setForm({ ...form, priceLevel: p.level })}>{p.label}</Chip>)}
                </div>
                <p className="rc-eyebrow">Asosiy masalliqlar</p>
                <div className="chips">
                  {ingredients.map((i) => <Chip key={i.id} active={form.ingredientIds.includes(i.id)} onClick={() => setForm({ ...form, ingredientIds: toggle(form.ingredientIds, i.id) })}>{i.name}</Chip>)}
                </div>
              </>
            )}

            {error && <p className="error">{error}</p>}
            <div className="sheet-actions">
              <button type="submit" className="btn btn-primary rc-save" disabled={saving}>{saving ? "Saqlanmoqda…" : "Saqlash"}</button>
              {form.id && baseEditable && <button type="button" className="btn btn-danger rc-remove" onClick={remove}>O&apos;chirish</button>}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}