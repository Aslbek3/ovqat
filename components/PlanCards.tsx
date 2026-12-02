"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { MEALS, categoryOf } from "@/lib/constants";
import { api } from "@/lib/client";
import { addDays, dayKey, relativeDayLabel } from "@/lib/dates";
import { confirmDialog, hapticImpact, hapticNotify } from "@/lib/telegram";
import type { PlanDTO } from "@/lib/types";
import { sharePlan, type ShareResult } from "@/lib/share-client";
import { Skel } from "./Skeleton";
import Toast, { type ToastData } from "./Toast";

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

const mealInfo = (k: string) => MEALS.find((m) => m.key === k);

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
      <div className="plan-list" aria-busy="true">
        <Skel h={120} r={20} />
      </div>
    );
  if (plans.length === 0)
    return (
      <div className="plan-empty">
        <span aria-hidden>🗓️</span>
        <p>{canManage ? "Bugun hali reja yo'q. Pastdan ovqat tanlang." : "Bugun hali reja belgilanmagan. Oshpaz belgilaganda shu yerda ko'rinadi."}</p>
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

  // Kun bo'yicha guruhlaymiz
  const byDay = new Map<string, PlanDTO[]>();
  for (const p of plans) byDay.set(p.date, [...(byDay.get(p.date) ?? []), p]);

  return (
    <div className="plan-list">
      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
      {[...byDay.entries()].map(([date, list]) => (
        <section key={date} className="group">
          <h2 className="group-title">{relativeDayLabel(date)}</h2>
          {list.map((p) => {
            const meal = mealInfo(p.meal);
            const cat = p.category ? categoryOf(p.category) : null;
            return (
              <article key={p.id} className={`plan-card${p.status === "tayyor" ? " done" : ""}`}>
                <div className="plan-top">
                  <span className="pill">
                    {meal?.emoji} {meal?.label}
                  </span>
                  {p.status === "tayyor" && <span className="badge badge-ok">✅ Tayyor</span>}
                  <button className="icon-btn plan-share" aria-label={`${p.dishName} rejasini ulashish`} onClick={() => share(p)}>
                    📤
                  </button>
                  {canManage && p.status !== "tayyor" && (
                    <button
                      className="icon-btn danger plan-x"
                      aria-label={`${p.dishName} rejasini o'chirish`}
                      onClick={async () => {
                        if (await confirmDialog(`«${p.dishName}» rejadan olib tashlansinmi?`)) run(() => api(`/api/plans/${p.id}`, { method: "DELETE" }));
                      }}
                    >
                      ✕
                    </button>
                  )}
                </div>
                <h3 className="plan-name">
                  {p.dishId ? <Link href={`/retsept/${p.dishId}`}>{p.dishName}</Link> : p.dishName} <span aria-hidden>{cat?.emoji}</span>
                </h3>
                <p className="muted small">
                  {p.cookName ? `👩‍🍳 ${p.cookName} pishiryapti` : "👩‍🍳 Pishiruvchi belgilanmagan"} · 👥 {p.people} kishi
                  {p.cookTime ? ` · ⏱ ${p.cookTime} daq` : ""}
                </p>
                {extrasLine(p) && <p className="muted small">🥤 {extrasLine(p)}</p>}

                <div className="vote-row">
                  <button className={`vote-btn${p.myVote === 1 ? " on" : ""}`} aria-pressed={p.myVote === 1} aria-label="Yoqadi" onClick={() => vote(p, 1)}>
                    👍{p.up.length > 0 ? ` ${p.up.length}` : ""}
                  </button>
                  <button className={`vote-btn${p.myVote === -1 ? " on down" : ""}`} aria-pressed={p.myVote === -1} aria-label="Yoqmaydi" onClick={() => vote(p, -1)}>
                    👎{p.down.length > 0 ? ` ${p.down.length}` : ""}
                  </button>
                </div>
                {(p.up.length > 0 || p.down.length > 0) && (
                  <p className="voters small muted" aria-label="Ovoz berganlar">
                    {p.up.length > 0 && <span>👍 {p.up.map((v) => v.name).join(", ")}</span>}
                    {p.down.length > 0 && <span>👎 {p.down.map((v) => v.name).join(", ")}</span>}
                  </p>
                )}

                {canManage && p.status !== "tayyor" && (
                  <button
                    className="btn btn-primary ready-btn"
                    onClick={() => ready(p)}
                  >
                    Ovqat tayyor 🍽
                  </button>
                )}
              </article>
            );
          })}
        </section>
      ))}
    </div>
  );
}