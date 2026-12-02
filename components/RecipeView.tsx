"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import CookMode from "./CookMode";
import PlanSheet from "./PlanSheet";
import PrimaryAction from "./PrimaryAction";
import { useApp } from "./AppProvider";
import { RecipeSkeleton } from "./Skeleton";
import { categoryOf, type RecipeDTO } from "@/lib/constants";
import { api } from "@/lib/client";
import { MAX_SERVINGS, MIN_SERVINGS, formatAmount, scaleAmount, youtubeSearchUrl } from "@/lib/recipe";
import { bindTgBackButton, hapticImpact, hapticNotify, hapticSelect, openExternal } from "@/lib/telegram";

const DEFAULT_PEOPLE = 4;

export default function RecipeView({ id }: { id: number }) {
  const router = useRouter();
  const { isCook } = useApp();
  const [data, setData] = useState<RecipeDTO | null>(null);
  const [error, setError] = useState("");
  const [people, setPeople] = useState(DEFAULT_PEOPLE);
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [cooking, setCooking] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [plannedMsg, setPlannedMsg] = useState("");
  const [actionError, setActionError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setError("");
    api<RecipeDTO>(`/api/recipes/${id}`)
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, [id, attempt]);

  const goBack = () => (window.history.length > 1 ? router.back() : router.push("/"));

  // Telegram "Orqaga": pishirish rejimida — rejimdan chiqish, aks holda oldingi sahifa
  useEffect(() => bindTgBackButton(true, () => (cooking ? setCooking(false) : goBack())), [cooking]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error)
    return (
      <div className="page">
        <p className="error">{error}</p>
        <button className="btn btn-primary" onClick={() => setAttempt((n) => n + 1)}>
          Qayta urinish
        </button>
        <Link href="/" className="btn btn-secondary">
          ← Bosh sahifa
        </Link>
      </div>
    );
  if (!data) return <RecipeSkeleton />;

  const { dish } = data;
  const cat = categoryOf(dish.category);
  const hasRecipe = data.items.length > 0 || data.steps.length > 0;
  const doneCount = data.items.filter((it) => checked.has(it.id)).length;

  const setVerified = async (value: boolean) => {
    setActionError("");
    setData({ ...data, dish: { ...dish, isVerified: value } });
    try {
      await api(`/api/dishes/${dish.id}`, { method: "PATCH", body: { isVerified: value } });
      if (value) hapticNotify("success");
    } catch (e) {
      setData({ ...data, dish: { ...dish, isVerified: !value } });
      setActionError((e as Error).message);
    }
  };

  const changePeople = (d: number) => {
    const next = Math.min(MAX_SERVINGS, Math.max(MIN_SERVINGS, people + d));
    if (next !== people) {
      setPeople(next);
      hapticSelect();
    }
  };

  return (
    <div className="page recipe">
      <header className="recipe-head">
        <button className="icon-btn back-btn" aria-label="Orqaga" onClick={goBack}>
          ←
        </button>
        <div className="row-main">
          <h1 className="recipe-title">
            {dish.name} <span aria-hidden>{cat?.emoji}</span>
          </h1>
          <p className="muted small">
            ⏱ {dish.cookTime} daq · {cat?.label}
          </p>
        </div>
      </header>

      {plannedMsg && (
        <p className="notice">
          <span>{plannedMsg}</span>
        </p>
      )}
      {data.isOverride && <p className="muted small">✏️ Bu retsept oilangiz uchun o'zgartirilgan</p>}
      {actionError && <p className="error">{actionError}</p>}
      {hasRecipe && (
        <div className="verify-row">
          {dish.isVerified ? (
            <>
              <span className="badge badge-ok">✅ Tekshirilgan</span>
              {isCook && (
                <button className="link-btn verify-undo" onClick={() => setVerified(false)}>
                  Belgini olib tashlash
                </button>
              )}
            </>
          ) : (
            <>
              <span className="badge badge-warn">⚠️ Tekshirilmagan</span>
              {isCook && (
                <button className="link-btn verify-do" onClick={() => setVerified(true)}>
                  Tekshirdim, to&apos;g&apos;ri
                </button>
              )}
            </>
          )}
        </div>
      )}

      {!hasRecipe ? (
        <div className="empty-state">
          <div className="empty-illus" aria-hidden>
            📖
          </div>
          <p className="stage-title">Retsept hali yo&apos;q</p>
          <p className="muted">{isCook ? "Ovqatlar sahifasida tahrirlash orqali qo'shishingiz mumkin." : "Oshpaz qo'shganda shu yerda ko'rinadi."}</p>
          {isCook && (
            <Link href="/ovqatlar" className="btn btn-primary">
              📋 Ovqatlar
            </Link>
          )}
          <button className="btn btn-secondary" onClick={() => openExternal(youtubeSearchUrl(dish.name))}>
            ▶️ YouTube&apos;da ko&apos;rish
          </button>
        </div>
      ) : (
        <>
          <section className="servings-card">
            <span className="servings-label">👥 Necha kishi?</span>
            <div className="stepper">
              <button aria-label="Kamaytirish" onClick={() => changePeople(-1)} disabled={people <= MIN_SERVINGS}>
                −
              </button>
              <span className="stepper-value" aria-live="polite">
                {people}
              </span>
              <button aria-label="Ko'paytirish" onClick={() => changePeople(1)} disabled={people >= MAX_SERVINGS}>
                +
              </button>
            </div>
          </section>

          {data.items.length > 0 && (
            <section className="group">
              <h2 className="group-title row-between">
                <span>Masalliqlar</span>
                <span>
                  {doneCount}/{data.items.length}
                </span>
              </h2>
              <ul className="list">
                {data.items.map((it) => {
                  const on = checked.has(it.id);
                  return (
                    <li key={it.id}>
                      <label className={`row check-row${on ? " done" : ""}`}>
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => {
                            hapticSelect();
                            setChecked((s) => {
                              const n = new Set(s);
                              if (n.has(it.id)) n.delete(it.id);
                              else n.add(it.id);
                              return n;
                            });
                          }}
                        />
                        <span className="check-box" aria-hidden />
                        <span className="row-main row-title">{it.name}</span>
                        <span className="amount">{formatAmount(scaleAmount(it.amount, it.unit, data.servings, people), it.unit)}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {data.steps.length > 0 && (
            <section className="group">
              <h2 className="group-title">Tayyorlash</h2>
              <ol className="steps">
                {data.steps.map((st, i) => (
                  <li key={st.id} className="step">
                    <span className="step-num">{i + 1}</span>
                    <div className="step-body">
                      <p>{st.text}</p>
                      {st.minutes && <span className="pill small-pill">⏱ {st.minutes} daq</span>}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <div className="recipe-actions">
            {isCook && (
              <button className="btn btn-soft" onClick={() => setPlanning(true)}>
                📅 Rejaga qo&apos;shish
              </button>
            )}
            <button className="btn btn-secondary btn-xl" onClick={() => openExternal(youtubeSearchUrl(dish.name))}>
              ▶️ YouTube&apos;da ko&apos;rish
            </button>
          </div>
          {data.steps.length > 0 && (
            <PrimaryAction
              sticky
              visible={!cooking && !planning}
              text="👨‍🍳 Pishirishni boshlash"
              onClick={() => {
                hapticImpact("medium");
                setCooking(true);
              }}
            />
          )}
        </>
      )}

      {planning && (
        <PlanSheet
          dish={dish}
          onClose={() => setPlanning(false)}
          onSaved={(r) => {
            setPlanning(false);
            setPlannedMsg(`✅ ${r.plan.dishName} rejaga qo'shildi`);
          }}
        />
      )}
      {cooking && <CookMode name={dish.name} steps={data.steps} onClose={() => setCooking(false)} />}
    </div>
  );
}
