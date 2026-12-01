"use client";
import { useEffect, useRef, useState } from "react";
import Chip, { toggle } from "./Chip";
import {
  CATEGORIES,
  MEALS,
  NO_REPEAT_DAYS,
  TIME_OPTIONS,
  categoryOf,
  currentSeason,
  seasonOf,
  type DishDTO,
  type IngredientDTO,
} from "@/lib/constants";
import { api, seasonBanner } from "@/lib/client";
import { hapticImpact, hapticNotify } from "@/lib/telegram";
import type { PickResponse, RelaxKey } from "@/lib/pick";

type Filters = { meals: string[]; categories: string[]; maxTime: number | null; have: number[] };
const EMPTY: Filters = { meals: [], categories: [], maxTime: null, have: [] };
const STORAGE_KEY = "ovqat-tanla:filters";

type Phase = "idle" | "spinning" | "result" | "saved" | "empty";

const RELAX_LABEL: Record<RelaxKey, string> = {
  meals: "Mahal filtrini olib tashlash",
  categories: "Tur filtrini olib tashlash",
  maxTime: "Vaqt cheklovini olib tashlash",
  have: "“Uyda nima bor” ni tozalash",
  recent: "Takrorlanmaslikni vaqtincha o'chirish",
};

export default function Picker() {
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [ignoreRecent, setIgnoreRecent] = useState(false);
  const [ingredients, setIngredients] = useState<IngredientDTO[]>([]);
  const [names, setNames] = useState<string[]>([]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [dish, setDish] = useState<DishDTO | null>(null);
  const [poolSize, setPoolSize] = useState(0);
  const [reel, setReel] = useState({ name: "", key: 0 });
  const [suggestions, setSuggestions] = useState<{ key: RelaxKey; count: number }[]>([]);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<"filters" | "have" | null>(null);
  const exclude = useRef<number[]>([]);
  const busy = useRef(false);
  const [banner, setBanner] = useState<string | null>(null);

  // Saqlangan filtrlar + ma'lumotlarni yuklash
  useEffect(() => {
    setBanner(seasonBanner(currentSeason()));
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setFilters({ ...EMPTY, ...JSON.parse(saved) });
    } catch {}
    api<IngredientDTO[]>("/api/ingredients").then(setIngredients).catch(() => {});
    api<DishDTO[]>("/api/dishes")
      .then((d) => setNames(d.map((x) => x.name)))
      .catch(() => {});
  }, []);

  const updateFilters = (next: Filters) => {
    setFilters(next);
    exclude.current = [];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  /** Aylanish animatsiyasi: nomlar tez almashib, sekinlashib to'xtaydi */
  const runReel = (ms: number) =>
    new Promise<void>((resolve) => {
      const pool = names.length ? names : ["🍲", "🍛", "🥟", "🥗"];
      const start = Date.now();
      let delay = 55;
      let k = 0;
      const tick = () => {
        k++;
        setReel({ name: pool[Math.floor(Math.random() * pool.length)], key: k });
        if (Date.now() - start >= ms) return resolve();
        delay = Math.min(delay * 1.13, 220);
        setTimeout(tick, delay);
      };
      tick();
    });

  const spin = async (f: Filters = filters, noRepeatOff: boolean = ignoreRecent) => {
    if (busy.current) return;
    busy.current = true;
    setError("");
    setPhase("spinning");
    hapticImpact("medium");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      const [res] = await Promise.all([
        api<PickResponse>("/api/pick", {
          method: "POST",
          body: { ...f, ignoreRecent: noRepeatOff, exclude: exclude.current },
        }),
        runReel(reduce ? 250 : 1300),
      ]);
      if (res.dish) {
        setDish(res.dish);
        setPoolSize(res.poolSize);
        exclude.current = [...exclude.current, res.dish.id];
        setPhase("result");
        hapticNotify("success");
      } else {
        setSuggestions(res.suggestions);
        setPhase("empty");
        hapticNotify("warning");
      }
    } catch (e) {
      setError((e as Error).message);
      setPhase("idle");
    } finally {
      busy.current = false;
    }
  };

  const accept = async () => {
    if (!dish || busy.current) return;
    busy.current = true;
    try {
      await api("/api/history", { method: "POST", body: { dishId: dish.id } });
      exclude.current = [];
      setPhase("saved");
      hapticNotify("success");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      busy.current = false;
    }
  };

  const relax = (key: RelaxKey) => {
    if (key === "recent") {
      setIgnoreRecent(true);
      spin(filters, true);
      return;
    }
    const next = { ...filters, [key]: key === "maxTime" ? null : [] } as Filters;
    updateFilters(next);
    spin(next);
  };

  const clearAll = () => {
    updateFilters(EMPTY);
    spin(EMPTY);
  };

  const filterCount = (filters.meals.length ? 1 : 0) + (filters.categories.length ? 1 : 0) + (filters.maxTime ? 1 : 0);

  return (
    <div className="page picker">
      <header className="page-head">
        <h1>🍽️ Ovqat tanla</h1>
        {banner && <p className="muted small">{banner}</p>}
      </header>

      <section className={`stage stage-${phase}`} aria-live="polite">
        {phase === "idle" && (
          <div className="stage-idle">
            <div className="big-emoji" aria-hidden>
              🍽️
            </div>
            <p className="stage-title">Bugun nima pishiramiz?</p>
            <p className="muted">Tugmani bosing — men tanlab beraman</p>
          </div>
        )}

        {phase === "spinning" && (
          <div className="reel">
            <span key={reel.key} className="reel-name">
              {reel.name}
            </span>
          </div>
        )}

        {phase === "result" && dish && <DishCard dish={dish} poolSize={poolSize} />}

        {phase === "saved" && dish && (
          <div className="stage-idle">
            <div className="big-emoji" aria-hidden>
              ✅
            </div>
            <p className="stage-title">{dish.name}</p>
            <p className="muted">Tarixga yozildi. Yoqimli ishtaha! 😋</p>
            <p className="muted small">{NO_REPEAT_DAYS} kun davomida random'da chiqmaydi.</p>
          </div>
        )}

        {phase === "empty" && (
          <div className="empty">
            <div className="big-emoji" aria-hidden>
              😕
            </div>
            <p className="stage-title">Mos ovqat topilmadi</p>
            <p className="muted">Filtrlarni biroz yumshatib ko'ring:</p>
            <div className="relax-list">
              {suggestions.map((s) => (
                <button key={s.key} className="btn btn-soft" onClick={() => relax(s.key)}>
                  {RELAX_LABEL[s.key]} <span className="muted">· {s.count} ta</span>
                </button>
              ))}
              <button className="btn btn-ghost" onClick={clearAll}>
                Barcha filtrlarni tozalash
              </button>
            </div>
          </div>
        )}
      </section>

      {error && <p className="error">{error}</p>}

      <div className="actions">
        {phase === "result" ? (
          <div className="action-row">
            <button className="btn btn-primary btn-xl" onClick={accept}>
              Shuni qilaman ✅
            </button>
            <button className="btn btn-secondary btn-xl" onClick={() => spin()}>
              Boshqasi 🔄
            </button>
          </div>
        ) : (
          <button className="btn btn-primary btn-xxl" onClick={() => spin()} disabled={phase === "spinning"}>
            {phase === "spinning" ? "Tanlanmoqda…" : phase === "saved" ? "🎲 Yana tanlash" : "🎲 Ovqat tanla"}
          </button>
        )}
      </div>

      {ignoreRecent && (
        <div className="notice">
          <span>🔁 Takrorlanmaslik vaqtincha o&apos;chirilgan</span>
          <button
            className="link-btn"
            onClick={() => {
              setIgnoreRecent(false);
              exclude.current = [];
            }}
          >
            Yoqish
          </button>
        </div>
      )}

      {/* ---- Filtrlar ---- */}
      <section className="panel">
        <button
          className="panel-head"
          aria-expanded={open === "filters"}
          onClick={() => setOpen(open === "filters" ? null : "filters")}
        >
          <span>⚙️ Filtrlar{filterCount ? ` (${filterCount})` : ""}</span>
          <span className="chev" aria-hidden>
            {open === "filters" ? "▲" : "▼"}
          </span>
        </button>
        {open === "filters" && (
          <div className="panel-body">
            <p className="label">Mahal</p>
            <div className="chips">
              {MEALS.map((m) => (
                <Chip
                  key={m.key}
                  active={filters.meals.includes(m.key)}
                  onClick={() => updateFilters({ ...filters, meals: toggle(filters.meals, m.key) })}
                >
                  {m.emoji} {m.label}
                </Chip>
              ))}
            </div>
            <p className="label">Turi</p>
            <div className="chips">
              {CATEGORIES.map((c) => (
                <Chip
                  key={c.key}
                  active={filters.categories.includes(c.key)}
                  onClick={() => updateFilters({ ...filters, categories: toggle(filters.categories, c.key) })}
                >
                  {c.emoji} {c.label}
                </Chip>
              ))}
            </div>
            <p className="label">Maksimal vaqt</p>
            <div className="chips">
              <Chip active={filters.maxTime === null} onClick={() => updateFilters({ ...filters, maxTime: null })}>
                Cheklanmagan
              </Chip>
              {TIME_OPTIONS.map((t) => (
                <Chip key={t} active={filters.maxTime === t} onClick={() => updateFilters({ ...filters, maxTime: t })}>
                  ≤ {t} daq
                </Chip>
              ))}
            </div>
            {filterCount > 0 && (
              <button className="link-btn" onClick={() => updateFilters({ ...EMPTY, have: filters.have })}>
                Filtrlarni tozalash
              </button>
            )}
          </div>
        )}
      </section>

      {/* ---- Uyda nima bor ---- */}
      <section className="panel">
        <button className="panel-head" aria-expanded={open === "have"} onClick={() => setOpen(open === "have" ? null : "have")}>
          <span>🧺 Uyda nima bor?{filters.have.length ? ` (${filters.have.length})` : ""}</span>
          <span className="chev" aria-hidden>
            {open === "have" ? "▲" : "▼"}
          </span>
        </button>
        {open === "have" && (
          <div className="panel-body">
            <p className="muted small">
              Belgilasangiz, faqat shu masalliqlar bilan qilsa bo&apos;ladigan ovqatlar chiqadi. Piyoz, sarimsoq, yog&apos;,
              tuz, ziravor va non doim bor deb hisoblanadi.
            </p>
            <div className="chips">
              {ingredients.map((i) => (
                <Chip
                  key={i.id}
                  active={filters.have.includes(i.id)}
                  onClick={() => updateFilters({ ...filters, have: toggle(filters.have, i.id) })}
                >
                  {i.emoji} {i.name}
                </Chip>
              ))}
            </div>
            {filters.have.length > 0 && (
              <button className="link-btn" onClick={() => updateFilters({ ...filters, have: [] })}>
                Tozalash
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function DishCard({ dish, poolSize }: { dish: DishDTO; poolSize: number }) {
  const cat = categoryOf(dish.category);
  const season = seasonOf(dish.season);
  return (
    <article className="dish-card">
      <div className="dish-emoji" aria-hidden>
        {cat?.emoji}
      </div>
      <h2 className="dish-name">{dish.name}</h2>
      <div className="meta">
        <span className="pill">⏱ {dish.cookTime} daq</span>
        <span className="pill">
          {cat?.emoji} {cat?.label}
        </span>
        {dish.season !== "hamma" && (
          <span className="pill">
            {season?.emoji} {season?.label}
          </span>
        )}
      </div>
      {dish.ingredients.length > 0 && (
        <div className="ings">
          {dish.ingredients.map((i) => (
            <span key={i.id} className="ing">
              {i.emoji} {i.name}
            </span>
          ))}
        </div>
      )}
      <p className="muted small">Mos variantlar: {poolSize} ta</p>
    </article>
  );
}
