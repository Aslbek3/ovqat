"use client";
import { useEffect, useRef, useState } from "react";
import Chip, { toggle } from "./Chip";
import ResultCard from "./ResultCard";
import Toast, { type ToastData } from "./Toast";
import PlanSheet, { type PlanResult } from "./PlanSheet";
import ExtrasRows, { EMPTY_EXTRAS, extraIds, extrasOfPlan, type ExtrasValue } from "./ExtrasRows";
import { HomeSkeleton } from "./Skeleton";
import {
  CATEGORIES,
  MEALS,
  QUICK_TIME,
  TIME_OPTIONS,
  categoryOf,
  currentSeason,
  mealOf,
  type DishDTO,
  type IngredientDTO,
  type PickedDish,
} from "@/lib/constants";
import { api, prefersReducedMotion, seasonBanner } from "@/lib/client";
import { EMPTY_FILTERS, SESSION_KEY, restoreSession, type Filters, type SessionState } from "@/lib/filters";
import type { PickResponse, RelaxKey } from "@/lib/pick-core";
import { hapticImpact, hapticNotify } from "@/lib/telegram";
import { mealNow } from "@/lib/dates";

type Phase = "idle" | "spinning" | "result" | "empty";

const RELAX_LABEL: Record<RelaxKey, string> = {
  meals: "Mahal filtrini olib tashlash",
  categories: "Tur filtrini olib tashlash",
  maxTime: "Vaqt cheklovini olib tashlash",
  have: "“Uyda nima bor” ni tozalash",
  light: "“Yengil” ni o'chirish",
  cheap: "“Arzon” ni o'chirish",
  meat: "Go'sht filtrini o'chirish",
  recent: "7 kunlik takrorlanmaslikni o'chirish",
};

const REEL_MS = 600;

export default function Picker({ onPlanned, before, after }: { onPlanned?: () => void; before?: React.ReactNode; after?: React.ReactNode }) {
  const [session, setSession] = useState<SessionState | null>(null);
  const sessionRef = useRef<SessionState | null>(null);
  const [planFor, setPlanFor] = useState<PickedDish | null>(null);
  const [ingredients, setIngredients] = useState<IngredientDTO[]>([]);
  const names = useRef<string[]>([]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [dish, setDish] = useState<PickedDish | null>(null);
  const [poolSize, setPoolSize] = useState(0);
  const [extras, setExtras] = useState<ExtrasValue>(EMPTY_EXTRAS);
  const [reel, setReel] = useState({ name: "", key: 0 });
  const [suggestions, setSuggestions] = useState<{ key: RelaxKey; count: number }[]>([]);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<"filters" | "have" | null>(null);
  /** "Uyda nima bor?" ro'yxatini shu tanlov uchun vaqtincha o'chirish (saqlangan ro'yxatga tegmaydi) */
  const [ignoreHave, setIgnoreHaveState] = useState(false);
  const ignoreHaveRef = useRef(false);
  const setIgnoreHave = (v: boolean) => {
    ignoreHaveRef.current = v;
    setIgnoreHaveState(v);
  };
  const [toast, setToast] = useState<ToastData | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const busy = useRef(false);
  const stageRef = useRef<HTMLElement>(null);

  const commit = (s: SessionState) => {
    sessionRef.current = s;
    setSession(s);
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    } catch {}
  };

  // Sahifa har ko'ringanda: sessiyani tiklash (ertasi kuni tozalanadi), bugungi tanlovni yuklash
  useEffect(() => {
    let saved: unknown = null;
    try {
      saved = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null");
    } catch {}
    commit(restoreSession(saved, new Date()));
    setBanner(seasonBanner(currentSeason()));
    api<IngredientDTO[]>("/api/ingredients").then(setIngredients).catch(() => {});
    // Uydagi mahsulotlar — oilaning SAQLANGAN ro'yxati (kunlik sessiyaga bog'liq emas)
    api<number[]>("/api/pantry")
      .then((ids) => {
        const s = sessionRef.current;
        if (s) commit({ ...s, filters: { ...s.filters, have: ids } });
      })
      .catch(() => {});
    api<DishDTO[]>("/api/dishes")
      .then((d) => (names.current = d.filter((x) => !x.isHidden).map((x) => x.name)))
      .catch(() => {});
  }, []);

  // Natija (yoki "topilmadi") chiqqanda uni ko'rinadigan joyga silliq surib keltiramiz
  useEffect(() => {
    if (phase !== "result" && phase !== "empty") return;
    stageRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  }, [phase, dish?.id]);

  const showToast = (text: string, onUndo?: () => void) => setToast({ id: Date.now(), text, onUndo });

  const updateFilters = (filters: Filters) => commit({ ...sessionRef.current!, filters });

  /** Qisqa aylanish: ~600 ms davomida nomlar almashadi */
  const runReel = (ms: number) =>
    new Promise<void>((resolve) => {
      if (ms <= 0) return resolve();
      const pool = names.current.length ? names.current : ["🍲", "🍛", "🥟", "🥗"];
      let k = 0;
      const tick = () => {
        k++;
        setReel({ name: pool[Math.floor(Math.random() * pool.length)], key: k });
      };
      tick();
      const iv = setInterval(tick, 75);
      setTimeout(() => {
        clearInterval(iv);
        resolve();
      }, ms);
    });

  const spin = async (override?: Partial<Pick<SessionState, "filters" | "ignoreRecent">>) => {
    if (busy.current || !sessionRef.current) return;
    busy.current = true;
    const s = { ...sessionRef.current, ...override };
    setError("");
    setPhase("spinning");
    hapticImpact("light");
    try {
      const [res] = await Promise.all([
        api<PickResponse>("/api/pick", {
          method: "POST",
          body: { ...s.filters, have: ignoreHaveRef.current ? [] : s.filters.have, ignoreRecent: s.ignoreRecent, exclude: s.exclude },
        }),
        runReel(prefersReducedMotion() ? 0 : REEL_MS),
      ]);
      if (res.dish) {
        const exclude = res.cycled ? [res.dish.id] : [...s.exclude, res.dish.id];
        commit({ ...sessionRef.current!, ...override, exclude });
        setDish(res.dish);
        setExtras(EMPTY_EXTRAS);
        setPoolSize(res.poolSize);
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

  const accept = () => {
    if (dish && !busy.current) setPlanFor(dish);
  };

  /** Reja saqlandi: "Bekor qilish" — eski holatga qaytaradi */
  const planned = (r: PlanResult) => {
    setPlanFor(null);
    setPhase("idle");
    const s = sessionRef.current;
    if (s) commit({ ...s, exclude: [] });
    hapticNotify("success");
    onPlanned?.();
    showToast(`✅ ${r.plan.dishName} rejaga qo'shildi`, async () => {
      try {
        if (r.previous && r.previous.dishId)
          await api("/api/plans", { method: "POST", body: { date: r.previous.date, meal: r.previous.meal, dishId: r.previous.dishId, cookId: r.previous.cookId, people: r.previous.people, ...extraIds(extrasOfPlan(r.previous)) } });
        else await api(`/api/plans/${r.plan.id}`, { method: "DELETE" });
        onPlanned?.();
      } catch (e) {
        setError((e as Error).message);
      }
    });
  };

  const toggleFavorite = async () => {
    if (!dish) return;
    const next = !dish.isFavorite;
    setDish({ ...dish, isFavorite: next });
    hapticImpact("light");
    try {
      await api(`/api/dishes/${dish.id}`, { method: "PATCH", body: { isFavorite: next } });
    } catch (e) {
      setDish((d) => (d ? { ...d, isFavorite: !next } : d));
      setError((e as Error).message);
    }
  };

  const hide = async () => {
    if (!dish) return;
    const hidden = dish;
    try {
      await api(`/api/dishes/${hidden.id}`, { method: "PATCH", body: { isHidden: true } });
      names.current = names.current.filter((n) => n !== hidden.name);
      showToast(`🚫 ${hidden.name} endi chiqmaydi`, () => {
        api(`/api/dishes/${hidden.id}`, { method: "PATCH", body: { isHidden: false } }).catch(() => {});
        names.current.push(hidden.name);
      });
      spin();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const relax = (key: RelaxKey) => {
    const s = sessionRef.current!;
    if (key === "recent") {
      commit({ ...s, ignoreRecent: true });
      spin({ ignoreRecent: true });
      return;
    }
    if (key === "have") {
      setIgnoreHave(true);
      spin();
      return;
    }
    const f = { ...s.filters };
    if (key === "maxTime") f.maxTime = null;
    else if (key === "light") f.light = false;
    else if (key === "cheap") f.cheap = false;
    else if (key === "meat") f.meat = null;
    else if (key === "meals") f.meals = [];
    else if (key === "categories") f.categories = [];
    updateFilters(f);
    spin({ filters: f });
  };

  /** Barcha filtrlarni tozalash (saqlangan "uyda nima bor" ro'yxati o'chmaydi — faqat shu safar hisobga olinmaydi) */
  const clearAll = () => {
    const s = sessionRef.current!;
    commit({ ...s, filters: { ...EMPTY_FILTERS, have: s.filters.have }, ignoreRecent: false });
    setIgnoreHave(true);
  };

  /** Uydagi mahsulotlar chipi: oilaning umumiy ro'yxatiga saqlanadi */
  const togglePantry = (id: number) => {
    const s = sessionRef.current!;
    const next = toggle(s.filters.have, id);
    updateFilters({ ...s.filters, have: next });
    setIgnoreHave(false);
    api("/api/pantry", { method: "PUT", body: { ids: next } }).catch((e: Error) => setError(e.message));
  };
  if (!session) {
    return (
      <div className="page home">
        <PageHead banner={banner} />
        <HomeSkeleton />
      </div>
    );
  }

  const f = session.filters;

  // ---- Faol filtrlar (✕ bilan) ----
  const active: { key: string; label: string; remove: () => void }[] = [];
  for (const m of f.meals) {
    const meal = mealOf(m);
    active.push({ key: `m-${m}`, label: `${meal?.emoji} ${meal?.label}`, remove: () => updateFilters({ ...f, meals: f.meals.filter((x) => x !== m) }) });
  }
  for (const c of f.categories) {
    const cat = categoryOf(c);
    active.push({ key: `c-${c}`, label: `${cat?.emoji} ${cat?.label}`, remove: () => updateFilters({ ...f, categories: f.categories.filter((x) => x !== c) }) });
  }
  if (f.maxTime !== null) active.push({ key: "t", label: `⚡ ≤ ${f.maxTime} daq`, remove: () => updateFilters({ ...f, maxTime: null }) });
  if (f.light) active.push({ key: "l", label: "🥗 Yengil", remove: () => updateFilters({ ...f, light: false }) });
  if (f.meat) active.push({ key: "meat", label: f.meat === "with" ? "🥩 Go'shtli" : "🌱 Go'shtsiz", remove: () => updateFilters({ ...f, meat: null }) });
  if (f.cheap) active.push({ key: "ch", label: "💰 Arzon", remove: () => updateFilters({ ...f, cheap: false }) });
  if (f.have.length && !ignoreHave) active.push({ key: "h", label: `🧺 Uyda: ${f.have.length} ta`, remove: () => setIgnoreHave(true) });
  if (session.ignoreRecent)
    active.push({ key: "r", label: "🔁 7 kun qoidasi o'chiq", remove: () => commit({ ...session, ignoreRecent: false }) });

  const fast = f.maxTime !== null && f.maxTime <= QUICK_TIME;

  return (
    <div className="page home">
      <PageHead banner={banner} />
      {before}

      <section ref={stageRef} className={`stage stage-${phase}`} aria-live="polite">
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

        {phase === "result" && dish && (
          <ResultCard
            key={`card-${dish.id}`}
            dish={dish}
            poolSize={poolSize}
            onAccept={accept}
            onSkip={() => spin()}
            onFavorite={toggleFavorite}
            onHide={hide}
          />
        )}
        {phase === "result" && dish && (
          <ExtrasRows key={`extras-${dish.id}`} value={extras} onChange={setExtras} dishId={dish.id} meal={f.meals[0] ?? mealNow()} />
        )}

        {phase === "empty" && (
          <div className="empty">
            <div className="big-emoji" aria-hidden>
              😕
            </div>
            <p className="stage-title">Mos ovqat topilmadi</p>
            <p className="muted">Filtrlarni biroz yumshatib ko&apos;ring:</p>
            <div className="relax-list">
              {suggestions.map((s) => (
                <button key={s.key} className="btn btn-soft" onClick={() => relax(s.key)}>
                  {RELAX_LABEL[s.key]} <span className="muted">· {s.count} ta</span>
                </button>
              ))}
              <button
                className="btn btn-ghost"
                onClick={() => {
                  clearAll();
                  spin({ filters: EMPTY_FILTERS, ignoreRecent: false });
                }}
              >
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
            <button className="btn btn-secondary btn-xl" onClick={() => spin()} disabled={phase !== "result"}>
              Boshqasi 🔄
            </button>
            <button className="btn btn-primary btn-xl" onClick={accept}>
              Rejaga qo'shish 📅
            </button>
          </div>
        ) : (
          <button className="btn btn-primary btn-xxl" onClick={() => spin()} disabled={phase === "spinning"}>
            {phase === "spinning" ? "Tanlanmoqda…" : "🎲 Ovqat tanla"}
          </button>
        )}
      </div>

      {active.length > 0 && (
        <div className="active-row" aria-label="Faol filtrlar">
          {active.map((a) => (
            <button key={a.key} className="chip chip-x" onClick={a.remove} aria-label={`${a.label} — olib tashlash`}>
              {a.label} <span aria-hidden>✕</span>
            </button>
          ))}
          <button className="link-btn" onClick={clearAll}>
            Tozalash
          </button>
        </div>
      )}

      <div className="quick-row" aria-label="Tez filtrlar">
        <Chip className="quick" active={fast} onClick={() => updateFilters({ ...f, maxTime: fast ? null : QUICK_TIME })}>
          <span className="q-ico">⚡</span> Tez
        </Chip>
        <Chip className="quick" active={f.cheap} onClick={() => updateFilters({ ...f, cheap: !f.cheap })}>
          <span className="q-ico">💰</span> Arzon
        </Chip>
        <Chip className="quick" active={f.light} onClick={() => updateFilters({ ...f, light: !f.light })}>
          <span className="q-ico">🥗</span> Yengil
        </Chip>
        <Chip className="quick" active={f.meat === "with"} onClick={() => updateFilters({ ...f, meat: f.meat === "with" ? null : "with" })}>
          <span className="q-ico">🥩</span> Go&apos;shtli
        </Chip>
        <Chip className="quick" active={f.meat === "without"} onClick={() => updateFilters({ ...f, meat: f.meat === "without" ? null : "without" })}>
          <span className="q-ico">🌱</span> Go&apos;shtsiz
        </Chip>
      </div>

      {/* ---- Batafsil filtrlar ---- */}
      <section className="panel">
        <button className="panel-head" aria-expanded={open === "filters"} onClick={() => setOpen(open === "filters" ? null : "filters")}>
          <span>⚙️ Batafsil filtrlar</span>
          <span className="chev" aria-hidden>
            {open === "filters" ? "▲" : "▼"}
          </span>
        </button>
        {open === "filters" && (
          <div className="panel-body">
            <p className="label">Mahal</p>
            <div className="chips">
              {MEALS.map((m) => (
                <Chip key={m.key} active={f.meals.includes(m.key)} onClick={() => updateFilters({ ...f, meals: toggle(f.meals, m.key) })}>
                  {m.emoji} {m.label}
                </Chip>
              ))}
            </div>
            <p className="label">Turi</p>
            <div className="chips">
              {CATEGORIES.map((c) => (
                <Chip key={c.key} active={f.categories.includes(c.key)} onClick={() => updateFilters({ ...f, categories: toggle(f.categories, c.key) })}>
                  {c.emoji} {c.label}
                </Chip>
              ))}
            </div>
            <p className="label">Maksimal vaqt</p>
            <div className="chips">
              <Chip active={f.maxTime === null} onClick={() => updateFilters({ ...f, maxTime: null })}>
                Cheklanmagan
              </Chip>
              {TIME_OPTIONS.map((t) => (
                <Chip key={t} active={f.maxTime === t} onClick={() => updateFilters({ ...f, maxTime: t })}>
                  ≤ {t} daq
                </Chip>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="panel">
        <button className="panel-head" aria-expanded={open === "have"} onClick={() => setOpen(open === "have" ? null : "have")}>
          <span>🧺 Uyda nima bor?{f.have.length ? ` (${f.have.length})` : ""}{f.have.length && ignoreHave ? " · o'chiq" : ""}</span>
          <span className="chev" aria-hidden>
            {open === "have" ? "▲" : "▼"}
          </span>
        </button>
        {open === "have" && (
          <div className="panel-body">
            <p className="muted small">
              Belgilang — shu masalliqlar bilan qilsa bo&apos;ladigan ovqatlar chiqadi (1 ta masalliq yetishmasa ham chiqadi va
              kartada ko&apos;rsatiladi). Ro&apos;yxat oilangiz uchun saqlanadi va bozorlikda «Olindi» bosilganda o&apos;zi to&apos;ldiriladi. Piyoz, sarimsoq, yog&apos;, tuz, ziravor va non doim bor deb hisoblanadi.
            </p>
            <div className="chips">
              {ingredients.map((i) => (
                <Chip key={i.id} active={f.have.includes(i.id)} onClick={() => togglePantry(i.id)}>
                  {i.emoji} {i.name}
                </Chip>
              ))}
            </div>
          </div>
        )}
      </section>

      {after}

      {planFor && <PlanSheet dish={planFor} defaultMeal={f.meals[0]} initialExtras={extras} onClose={() => setPlanFor(null)} onSaved={planned} />}
      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

function PageHead({ banner }: { banner: string | null }) {
  return (
    <header className="page-head">
      <h1>🍽️ Ovqat tanla</h1>
      {banner && <p className="muted small">{banner}</p>}
    </header>
  );
}
