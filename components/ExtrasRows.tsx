"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronRight, RefreshCw, X } from "lucide-react";
import { EXTRA_KINDS, type ExtraKind } from "@/lib/constants";
import { api } from "@/lib/client";
import { hapticImpact } from "@/lib/telegram";
import type { ExtraDTO, PlanExtraDTO } from "@/lib/types";
import ExtraPicker from "./ExtraPicker";
import { catClass } from "./ui";

export type ExtraLike = ExtraDTO | PlanExtraDTO;
export type ExtrasValue = { drink: ExtraLike | null; fruit: ExtraLike | null; dessert: ExtraLike | null };
export type ExtraField = "drink" | "fruit" | "dessert";

export const EMPTY_EXTRAS: ExtrasValue = { drink: null, fruit: null, dessert: null };
export const FIELD_OF: Record<ExtraKind, ExtraField> = { ichimlik: "drink", meva: "fruit", desert: "dessert" };

/** PlanDTO.drink/fruit/dessert -> qiymat */
export const extrasOfPlan = (p: { drink: ExtraLike | null; fruit: ExtraLike | null; dessert: ExtraLike | null }): ExtrasValue => ({
  drink: p.drink ?? null,
  fruit: p.fruit ?? null,
  dessert: p.dessert ?? null,
});

/** POST /api/plans uchun: har uchala id yoki null */
export const extraIds = (v: ExtrasValue) => ({ drinkId: v.drink?.id ?? null, fruitId: v.fruit?.id ?? null, dessertId: v.dessert?.id ?? null });

type SuggestResponse = Record<ExtraKind, ExtraDTO | null>;

/**
 * Asosiy taom ostidagi 3 ta ixcham qator: Ichimlik / Meva / Desert.
 * Controlled: `value` + `onChange`. `dishId` ma'lum bo'lganda (va hech narsa tanlanmagan/tegilmagan bo'lsa)
 * bitta so'rov bilan hammasi avtomatik taklif qilinadi. Xato bo'lsa jim — qatorlar "Tanlanmagan" qoladi.
 */
export default function ExtrasRows({
  value,
  onChange,
  dishId,
  meal,
  date,
  compact = false,
  autoSuggest = true,
}: {
  value: ExtrasValue;
  onChange: (next: ExtrasValue) => void;
  dishId: number | null;
  meal: string;
  date?: string;
  compact?: boolean;
  /** false bo'lsa mount'da avtomatik taklif qilinmaydi (masalan mavjud rejani tahrirlashda) */
  autoSuggest?: boolean;
}) {
  const valueRef = useRef(value);
  valueRef.current = value;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const touched = useRef(false);
  const shown = useRef<Record<ExtraKind, number[]>>({ ichimlik: [], meva: [], desert: [] });
  const seq = useRef(0);
  const [loading, setLoading] = useState<Record<ExtraKind, boolean>>({ ichimlik: false, meva: false, desert: false });
  const [picker, setPicker] = useState<ExtraKind | null>(null);

  const remember = (v: ExtrasValue) => {
    for (const k of EXTRA_KINDS) {
      const e = v[FIELD_OF[k.key]];
      if (e && !shown.current[k.key].includes(e.id)) shown.current[k.key].push(e.id);
    }
  };

  const suggest = async (kinds: ExtraKind[]) => {
    if (!dishId) return;
    const my = ++seq.current;
    setLoading((l) => ({ ...l, ...Object.fromEntries(kinds.map((k) => [k, true])) }));
    try {
      const exclude: Partial<Record<ExtraKind, number[]>> = {};
      for (const k of kinds) exclude[k] = shown.current[k];
      const r = await api<SuggestResponse>("/api/extras/suggest", { method: "POST", body: { dishId, meal, date, kinds, exclude } });
      if (my !== seq.current) return;
      const next = { ...valueRef.current };
      for (const k of kinds) {
        const e = r[k];
        if (e) {
          next[FIELD_OF[k]] = e;
          if (!shown.current[k].includes(e.id)) shown.current[k].push(e.id);
        }
      }
      onChangeRef.current(next);
    } catch {
      // Jim: qatorlar "Tanlanmagan" bo'lib qoladi
    } finally {
      if (my === seq.current) setLoading({ ichimlik: false, meva: false, desert: false });
    }
  };

  // Asosiy taom aniq bo'lganda: tegilmagan va bo'sh bo'lsa — hammasini bir so'rovda taklif qilamiz
  useEffect(() => {
    touched.current = false;
    setLoading({ ichimlik: false, meva: false, desert: false });
    shown.current = { ichimlik: [], meva: [], desert: [] };
    remember(valueRef.current);
    const v = valueRef.current;
    if (autoSuggest && dishId && !v.drink && !v.fruit && !v.dessert) void suggest(EXTRA_KINDS.map((k) => k.key));
    return () => {
      seq.current++;
    };
  }, [dishId]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (kind: ExtraKind, e: ExtraLike | null) => {
    touched.current = true;
    seq.current++;
    setLoading({ ichimlik: false, meva: false, desert: false });
    const next = { ...valueRef.current, [FIELD_OF[kind]]: e };
    remember(next);
    onChange(next);
  };

  return (
    <div className={`ex-rows${compact ? " ex-compact" : ""}`} role="group" aria-label="Qo'shimchalar">
      {EXTRA_KINDS.map((k) => {
        const e = value[FIELD_OF[k.key]];
        const busy = loading[k.key];
        return (
          <div key={k.key} className={`ex-row${e ? "" : " empty"}`}>
            <button
              type="button"
              className="ex-main"
              aria-label={`${k.label}: ${e ? e.name : "tanlanmagan"}. O'zgartirish`}
              onClick={() => setPicker(k.key)}
            >
              <span className={`ex-dot ${catClass(k.key)}`} aria-hidden>
                {e?.emoji || k.emoji}
              </span>
              <span className="ex-text">
                <span className="ex-kind">{k.label}</span>
                {busy && !e ? <span className="skel ex-skel" aria-hidden /> : <span className="ex-name">{e ? e.name : "Tanlanmagan"}</span>}
              </span>
              <ChevronRight className="ico ex-chev" aria-hidden />
            </button>
            <button
              type="button"
              className="ex-btn"
              aria-label={`${k.label}ni qayta taklif qilish`}
              disabled={!dishId || busy}
              onClick={() => {
                hapticImpact("light");
                touched.current = true;
                void suggest([k.key]);
              }}
            >
              <RefreshCw className={`ico${busy ? " ex-spin" : ""}`} aria-hidden />
            </button>
            {e && (
              <button type="button" className="ex-btn" aria-label={`${k.label}ni olib tashlash`} onClick={() => set(k.key, null)}>
                <X className="ico" aria-hidden />
              </button>
            )}
          </div>
        );
      })}
      {picker && (
        <ExtraPicker
          kind={picker}
          selectedId={value[FIELD_OF[picker]]?.id ?? null}
          onPick={(e) => {
            set(picker, e);
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}
