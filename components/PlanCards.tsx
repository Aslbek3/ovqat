"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Check, ChefHat, Share2, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { MEALS, categoryOf } from "@/lib/constants";
import { api } from "@/lib/client";
import { addDays, dayKey, longDayLabel, relativeDayLabel } from "@/lib/dates";
import { confirmDialog, hapticImpact, hapticNotify } from "@/lib/telegram";
import type { PlanDTO } from "@/lib/types";
import { sharePlan, type ShareResult } from "@/lib/share-client";
import { Skel } from "./Skeleton";
import Toast, { type ToastData } from "./Toast";
import { useApp } from "./AppProvider";
import { MealIcon } from "./PlanSheet";
import { AvatarStack, CatCircle, Ikat, MetaRow } from "./ui";

/** Bugun va ertangi rejalar. Ko'rinib turganda har 8 soniyada yangilanadi (oddiy polling). */
export function usePlans(days = 2, refreshKey = 0) {
  const [plans, setPlans] = useState<PlanDTO[] | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    const t = dayKey(new Date());
    try {
      setPlans(await api<PlanDTO[]>(`/api/plans?from=${t}&to=${addDays(t, days - 1)}`));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [days]);
  useEffect(() => {
    load();
    const iv = setInterval(() => document.visibilityState === "visible" && load(), 8000);
    return () => clearInterval(iv);
  }, [load, refreshKey]);
  return { plans, setPlans, reload: load, error };
}

const mealInfo = (k: string) => MEALS.find((m) => m.key === k);
const mealIndex = (k: string) => MEALS.findIndex((m) => m.key === k);

/** Bosh sahifa sarlavhasi: oila nomi (h1) + bugungi sana */
export function HomeHeader() {
  const { me } = useApp();
  const [label, setLabel] = useState("");
  useEffect(() => setLabel(longDayLabel()), []);
  return (
    <header className="hm-head">
      <h1>{me.group?.name}</h1>
      <p className="hm-date">{label || " "}</p>
    </header>
  );
}

const SHARE_TEXT: Record<ShareResult, string | null> = {
  shared: "Ulashildi",
  copied: "Matn nusxalandi",
  link: "Ulashish oynasi ochildi",
  cancelled: null,
  error: "Ulashib bo'lmadi. Qayta urinib ko'ring.",
};

/** "Ichimlik · Meva · Desert" nomlari (tanlanganlari) */
const extrasLine = (p: PlanDTO) =>
  [p.drink, p.fruit, p.dessert]
    .filter((x): x is NonNullable<typeof x> => !!x)
    .map((x) => x.name)
    .join(" · ");

function ShareBtn({ p, onShare }: { p: PlanDTO; onShare: (p: PlanDTO) => void }) {
  return (
    <button className="hm-sm hm-tonal hm-share" onClick={() => onShare(p)}>
      <Share2 className="ico" aria-hidden /> Ulashish
    </button>
  );
}

function Votes({ p, onVote }: { p: PlanDTO; onVote: (p: PlanDTO, v: 1 | -1) => void }) {
  const names = [...new Set([...p.up, ...p.down].map((v) => v.name))];
  return (
    <div className="hm-votes">
      <button className={`vote-chip${p.myVote === 1 ? " on" : ""}`} aria-pressed={p.myVote === 1} aria-label="Yoqadi" onClick={() => onVote(p, 1)}>
        <ThumbsUp className="ico" />
        {p.up.length > 0 && <span>{p.up.length}</span>}
      </button>
      <button className={`vote-chip${p.myVote === -1 ? " on down" : ""}`} aria-pressed={p.myVote === -1} aria-label="Yoqmaydi" onClick={() => onVote(p, -1)}>
        <ThumbsDown className="ico" />
        {p.down.length > 0 && <span>{p.down.length}</span>}
      </button>
      <AvatarStack names={names} />
    </div>
  );
}

export default function PlanCards({
  plans,
  canManage,
  reload,
  onError,
}: {
  plans: PlanDTO[] | null;
  canManage: boolean;
  reload: () => void;
  onError: (m: string) => void;
}) {
  const [toast, setToast] = useState<ToastData | null>(null);
  if (!plans)
    return (
      <div className="hm-hero" aria-busy="true">
        <div className="hm-hero-body">
          <div className="hm-hero-top">
            <Skel w={64} h={64} r={32} />
            <div className="hm-hero-main">
              <Skel w="40%" h={14} />
              <Skel w="75%" h={28} />
            </div>
          </div>
          <Skel w="55%" h={14} />
        </div>
      </div>
    );

  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      reload();
    } catch (e) {
      onError((e as Error).message);
      hapticNotify("error");
    }
  };
  /** "Ovqat tayyor" → shu ovqat masalliqlarini uydagi ro'yxatdan olib tashlashni taklif qilamiz (majburiy emas) */
  const ready = async (p: PlanDTO) => {
    hapticImpact("medium");
    try {
      const r = await api<PlanDTO & { pantryOverlap?: { id: number; name: string }[] }>(`/api/plans/${p.id}/ready`, { method: "POST" });
      reload();
      if (r.pantryOverlap?.length && p.dishId) {
        const names = r.pantryOverlap.map((x) => x.name).join(", ");
        setToast({
          id: Date.now(),
          text: `Uydan olib tashlaymi: ${names}?`,
          actionLabel: "Olib tashlash",
          onUndo: () => void api("/api/pantry/consume", { method: "POST", body: { dishId: p.dishId } }).catch((e: Error) => onError(e.message)),
        });
      }
    } catch (e) {
      onError((e as Error).message);
      hapticNotify("error");
    }
  };
  const share = async (p: PlanDTO) => {
    hapticImpact("light");
    let r: ShareResult;
    try {
      r = await sharePlan(p.id);
    } catch {
      r = "error";
    }
    const text = SHARE_TEXT[r];
    if (text) setToast({ id: Date.now(), text });
    if (r === "error") hapticNotify("error");
  };
  const vote = (p: PlanDTO, value: 1 | -1) => {
    hapticImpact("light");
    return run(() => api(`/api/plans/${p.id}/vote`, { method: "POST", body: { value } }));
  };
  const remove = async (p: PlanDTO) => {
    if (await confirmDialog(`«${p.dishName}» rejadan olib tashlansinmi?`)) run(() => api(`/api/plans/${p.id}`, { method: "DELETE" }));
  };

  const today = dayKey(new Date());
  const todays = plans.filter((p) => p.date === today).sort((a, b) => mealIndex(a.meal) - mealIndex(b.meal));
  const hero = todays.find((p) => p.status !== "tayyor") ?? todays[todays.length - 1] ?? null;
  const rest = [...todays.filter((p) => p !== hero), ...plans.filter((p) => p.date !== today)];

  return (
    <div className="hm-plans">
      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}

      {hero ? (
        <HeroCard p={hero} canManage={canManage} onReady={ready} onVote={vote} onRemove={remove} onShare={share} />
      ) : (
        <section className="hm-hero hm-hero-empty">
          <div className="hm-hero-body">
            <h2 className="hm-hero-name">Bugun nima pishiramiz?</h2>
            <p className="hm-hint">
              {canManage ? "Pastdagi «Ovqat tanla» tugmasini bosing yoki qidiruvdan tanlang." : "Oshpaz hali reja belgilamagan. Belgilaganda shu yerda ko'rinadi."}
            </p>
          </div>
          <Ikat />
        </section>
      )}

      {rest.length > 0 && (
        <ul className="flat-list hm-rows">
          {rest.map((p) => {
            const meal = mealInfo(p.meal);
            const cat = p.category ? categoryOf(p.category) : null;
            const done = p.status === "tayyor";
            return (
              <li key={p.id} className={`hm-row${done ? " done" : ""}`}>
                <div className="hm-row-main">
                  <CatCircle emoji={cat?.emoji ?? "🍽️"} category={p.category} size={40} />
                  <div className="hm-row-text">
                    <span className="hm-row-title">{p.dishId ? <Link href={`/retsept/${p.dishId}`}>{p.dishName}</Link> : p.dishName}</span>
                    <span className="hm-row-meta">
                      {p.date !== today && <span>{relativeDayLabel(p.date)}</span>}
                      <span>
                        <MealIcon meal={p.meal} /> {meal?.label}
                      </span>
                      {p.cookName && (
                        <span>
                          <ChefHat className="ico" aria-hidden /> {p.cookName}
                        </span>
                      )}
                      {done && (
                        <span className="hm-ok">
                          <Check className="ico" aria-hidden /> Tayyor
                        </span>
                      )}
                    </span>
                    {extrasLine(p) && <span className="ex-meta">{extrasLine(p)}</span>}
                  </div>
                </div>
                <div className="hm-row-actions">
                  <Votes p={p} onVote={vote} />
                  <ShareBtn p={p} onShare={share} />
                  {canManage && !done && (
                    <button className="hm-sm hm-tonal" onClick={() => ready(p)}>
                      Ovqat tayyor
                    </button>
                  )}
                  {canManage && !done && (
                    <button className="iconbtn danger" aria-label={`${p.dishName} rejasini o'chirish`} onClick={() => remove(p)}>
                      <X className="ico" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function HeroCard({
  p,
  canManage,
  onReady,
  onVote,
  onRemove,
  onShare,
}: {
  p: PlanDTO;
  canManage: boolean;
  onReady: (p: PlanDTO) => void;
  onVote: (p: PlanDTO, v: 1 | -1) => void;
  onRemove: (p: PlanDTO) => void;
  onShare: (p: PlanDTO) => void;
}) {
  const meal = mealInfo(p.meal);
  const cat = p.category ? categoryOf(p.category) : null;
  const done = p.status === "tayyor";
  return (
    <section className={`hm-hero${done ? " done" : ""}`}>
      <div className="hm-hero-body">
        <div className="hm-hero-top">
          <CatCircle emoji={cat?.emoji ?? "🍽️"} category={p.category} size={64} />
          <div className="hm-hero-main">
            <span className="hm-eyebrow">
              <MealIcon meal={p.meal} /> {meal?.label}
              {done && (
                <span className="hm-ok">
                  <Check className="ico" aria-hidden /> Tayyor
                </span>
              )}
            </span>
            <h2 className="hm-hero-name">{p.dishId ? <Link href={`/retsept/${p.dishId}`}>{p.dishName}</Link> : p.dishName}</h2>
          </div>
          {canManage && !done && (
            <button className="iconbtn danger" aria-label={`${p.dishName} rejasini o'chirish`} onClick={() => onRemove(p)}>
              <X className="ico" />
            </button>
          )}
        </div>
        <div className="hm-hero-info">
          <span className="hm-cook">
            <ChefHat className="ico" aria-hidden /> {p.cookName ? `${p.cookName} pishiryapti` : "Pishiruvchi belgilanmagan"}
          </span>
          <MetaRow time={p.cookTime} servings={p.people} />
          {extrasLine(p) && <span className="ex-meta">{extrasLine(p)}</span>}
        </div>
        <div className="hm-hero-actions">
          <Votes p={p} onVote={onVote} />
          <ShareBtn p={p} onShare={onShare} />
          {canManage && !done && (
            <button className="hm-sm hm-tonal" onClick={() => onReady(p)}>
              Ovqat tayyor
            </button>
          )}
        </div>
      </div>
      <Ikat />
    </section>
  );
}
