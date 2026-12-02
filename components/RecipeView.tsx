"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, Check, ClipboardList, Clock, Ellipsis, Minus, Play, Plus, TriangleAlert, X } from "lucide-react";
import CookMode from "./CookMode";
import PlanSheet from "./PlanSheet";
import PrimaryAction from "./PrimaryAction";
import { CatCircle, MetaRow, catClass } from "./ui";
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
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    api<RecipeDTO>(`/api/recipes/${id}`)
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, [id]);

  const goBack = () => (window.history.length > 1 ? router.back() : router.push("/"));

  // Telegram "Orqaga": pishirish rejimida — rejimdan chiqish, aks holda oldingi sahifa
  useEffect(() => bindTgBackButton(true, () => (cooking ? setCooking(false) : goBack())), [cooking]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error)
    return (
      <div className="page">
        <p className="error">{error}</p>
        <Link href="/" className="btn btn-secondary">
          <ArrowLeft className="ico" aria-hidden /> Bosh sahifa
        </Link>
      </div>
    );
  if (!data) return <RecipeSkeleton />;

  const { dish } = data;
  const cat = categoryOf(dish.category);
  const hasRecipe = data.items.length > 0 || data.steps.length > 0;
  const doneCount = data.items.filter((it) => checked.has(it.id)).length;

  const setVerified = async (value: boolean) => {
    setData({ ...data, dish: { ...dish, isVerified: value } });
    try {
      await api(`/api/dishes/${dish.id}`, { method: "PATCH", body: { isVerified: value } });
      if (value) hapticNotify("success");
    } catch (e) {
      setData({ ...data, dish: { ...dish, isVerified: !value } });
      setError((e as Error).message);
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
    <div className="page rc-page">
      <header className={`rc-hero ${catClass(dish.category)}`}>
        <div className="rc-hero-top">
          <button className="iconbtn rc-hero-btn" aria-label="Orqaga" onClick={goBack}>
            <ArrowLeft className="ico" />
          </button>
          {hasRecipe && isCook && (
            <div className="rc-menu-wrap">
              <button className="iconbtn rc-hero-btn" aria-label="Boshqa amallar" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
                <Ellipsis className="ico" />
              </button>
              {menuOpen && (
                <>
                  <button className="rc-menu-scrim" aria-label="Yopish" onClick={() => setMenuOpen(false)} />
                  <div className="rc-menu" role="menu">
                    <button
                      role="menuitem"
                      className="rc-menu-item"
                      onClick={() => {
                        setMenuOpen(false);
                        setVerified(!dish.isVerified);
                      }}
                    >
                      {dish.isVerified ? <X className="ico" /> : <Check className="ico" />}
                      {dish.isVerified ? "Tekshirildi belgisini olib tashlash" : "Tekshirildi deb belgilash"}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
        <CatCircle emoji={cat?.emoji ?? ""} category={dish.category} size={72} className="rc-hero-circle" />
        <h1 className="rc-title">{dish.name}</h1>
        <MetaRow className="rc-hero-meta" time={dish.cookTime} servings={dish.servings} price={dish.priceLevel} />
        {hasRecipe && (
          <span className={`rc-status${dish.isVerified ? " ok" : ""}`}>
            {dish.isVerified ? <Check className="ico" aria-hidden /> : <TriangleAlert className="ico" aria-hidden />}
            {dish.isVerified ? "Tekshirilgan" : "Tekshirilmagan"}
          </span>
        )}
      </header>

      {plannedMsg && (
        <p className="notice">
          <span>{plannedMsg}</span>
        </p>
      )}
      {data.isOverride && <p className="rc-hint">Bu retsept oilangiz uchun o&apos;zgartirilgan</p>}

      {!hasRecipe ? (
        <div className="rc-empty">
          <p className="rc-hint">Retsept hali yo&apos;q. {isCook ? "Ovqatlar sahifasida tahrirlash orqali qo'shishingiz mumkin." : "Oshpaz qo'shganda shu yerda ko'rinadi."}</p>
          <div className="rc-actions">
            {isCook && (
              <Link href="/ovqatlar" className="btn btn-secondary rc-btn">
                <ClipboardList className="ico" aria-hidden /> Ovqatlar
              </Link>
            )}
            <button className="btn btn-secondary rc-btn" onClick={() => openExternal(youtubeSearchUrl(dish.name))}>
              <Play className="ico" aria-hidden /> YouTube&apos;da ko&apos;rish
            </button>
          </div>
        </div>
      ) : (
        <>
          <section className="rc-servings">
            <span className="rc-eyebrow">Necha kishi?</span>
            <div className="rc-stepper">
              <button className="iconbtn rc-step-btn" aria-label="Kamaytirish" onClick={() => changePeople(-1)} disabled={people <= MIN_SERVINGS}>
                <Minus className="ico" />
              </button>
              <span className="rc-step-value" aria-live="polite">
                {people}
              </span>
              <button className="iconbtn rc-step-btn" aria-label="Ko'paytirish" onClick={() => changePeople(1)} disabled={people >= MAX_SERVINGS}>
                <Plus className="ico" />
              </button>
            </div>
          </section>

          {data.items.length > 0 && (
            <section className="rc-section">
              <h2 className="rc-eyebrow rc-section-head">
                <span>Masalliqlar</span>
                <span>
                  {doneCount}/{data.items.length}
                </span>
              </h2>
              <ul className="flat-list">
                {data.items.map((it) => {
                  const on = checked.has(it.id);
                  return (
                    <li key={it.id}>
                      <label className={`rc-ing${on ? " done" : ""}`}>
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
                        <span className="rc-check" aria-hidden>
                          <Check className="ico" />
                        </span>
                        <span className="rc-ing-name">{it.name}</span>
                        <span className="rc-ing-amount">{formatAmount(scaleAmount(it.amount, it.unit, data.servings, people), it.unit)}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {data.steps.length > 0 && (
            <section className="rc-section">
              <h2 className="rc-eyebrow rc-section-head">Tayyorlash</h2>
              <ol className="rc-steps">
                {data.steps.map((st, i) => (
                  <li key={st.id} className={`rc-step ${catClass(dish.category)}`}>
                    <span className="rc-step-num">{i + 1}</span>
                    <div className="rc-step-body">
                      <p>{st.text}</p>
                      {st.minutes && (
                        <span className="meta">
                          <span>
                            <Clock className="ico" aria-hidden /> {st.minutes} daq
                          </span>
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <div className="rc-actions">
            {isCook && (
              <button className="btn btn-secondary rc-btn" onClick={() => setPlanning(true)}>
                <CalendarDays className="ico" aria-hidden /> Rejaga qo&apos;shish
              </button>
            )}
            <button className="btn btn-secondary rc-btn" onClick={() => openExternal(youtubeSearchUrl(dish.name))}>
              <Play className="ico" aria-hidden /> YouTube&apos;da ko&apos;rish
            </button>
          </div>
          {data.steps.length > 0 && (
            <PrimaryAction
              text="Pishirishni boshlash"
              visible={!cooking && !planning}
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
            setPlannedMsg(`${r.plan.dishName} rejaga qo'shildi`);
          }}
        />
      )}
      {cooking && <CookMode name={dish.name} steps={data.steps} onClose={() => setCooking(false)} />}
    </div>
  );
}
