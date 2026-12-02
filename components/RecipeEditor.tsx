"use client";
import { MAX_SERVINGS, MIN_SERVINGS, NO_AMOUNT_UNIT, UNITS } from "@/lib/recipe";
import type { RecipeDTO } from "@/lib/constants";

export type EditItem = { key: string; name: string; amount: string; unit: string };
export type EditStep = { key: string; text: string; minutes: string };
export type EditRecipe = { servings: number; items: EditItem[]; steps: EditStep[] };

let seq = 0;
const key = () => `k${++seq}`;

export function toEditRecipe(r: RecipeDTO | null): EditRecipe {
  if (!r) return { servings: 4, items: [], steps: [] };
  return {
    servings: r.servings,
    items: r.items.map((it) => ({ key: key(), name: it.name, amount: it.amount === null ? "" : String(it.amount), unit: it.unit })),
    steps: r.steps.map((st) => ({ key: key(), text: st.text, minutes: st.minutes === null ? "" : String(st.minutes) })),
  };
}

/** API'ga yuboriladigan ko'rinish */
export function fromEditRecipe(r: EditRecipe) {
  return {
    servings: r.servings,
    items: r.items.map((it) => ({
      name: it.name,
      amount: it.unit === NO_AMOUNT_UNIT || it.amount.trim() === "" ? null : it.amount,
      unit: it.unit,
    })),
    steps: r.steps.map((st) => ({ text: st.text, minutes: st.minutes.trim() === "" ? null : Number(st.minutes) })),
  };
}

function move<T>(list: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function RowTools({ i, n, onMove, onRemove, label }: { i: number; n: number; onMove: (d: number) => void; onRemove: () => void; label: string }) {
  return (
    <div className="row-tools">
      <button type="button" className="tool" aria-label={`${label}: yuqoriga`} disabled={i === 0} onClick={() => onMove(-1)}>
        ↑
      </button>
      <button type="button" className="tool" aria-label={`${label}: pastga`} disabled={i === n - 1} onClick={() => onMove(1)}>
        ↓
      </button>
      <button type="button" className="tool danger" aria-label={`${label}: o'chirish`} onClick={onRemove}>
        ✕
      </button>
    </div>
  );
}

export default function RecipeEditor({ value, onChange }: { value: EditRecipe; onChange: (r: EditRecipe) => void }) {
  const setItem = (i: number, patch: Partial<EditItem>) =>
    onChange({ ...value, items: value.items.map((it, k) => (k === i ? { ...it, ...patch } : it)) });
  const setStep = (i: number, patch: Partial<EditStep>) =>
    onChange({ ...value, steps: value.steps.map((st, k) => (k === i ? { ...st, ...patch } : st)) });

  return (
    <div className="recipe-editor">
      <label className="label" htmlFor="servings">
        Necha kishilik (miqdorlar shunga yoziladi)
      </label>
      <select
        id="servings"
        className="input"
        value={value.servings}
        onChange={(e) => onChange({ ...value, servings: Number(e.target.value) })}
      >
        {Array.from({ length: MAX_SERVINGS - MIN_SERVINGS + 1 }, (_, k) => k + MIN_SERVINGS).map((n) => (
          <option key={n} value={n}>
            {n} kishi
          </option>
        ))}
      </select>

      <p className="label">Masalliqlar ({value.items.length})</p>
      {value.items.length === 0 && <p className="muted small">Hali masalliq yo&apos;q — pastdagi tugma bilan qo&apos;shing.</p>}
      <div className="edit-list">
        {value.items.map((it, i) => (
          <div key={it.key} className="edit-item">
            <input
              className="input"
              placeholder="Masalan: Guruch"
              value={it.name}
              maxLength={80}
              aria-label={`${i + 1}-masalliq nomi`}
              onChange={(e) => setItem(i, { name: e.target.value })}
            />
            <div className="edit-item-row">
              <input
                className="input amount-input"
                inputMode="decimal"
                placeholder={it.unit === NO_AMOUNT_UNIT ? "—" : "Miqdor"}
                disabled={it.unit === NO_AMOUNT_UNIT}
                value={it.unit === NO_AMOUNT_UNIT ? "" : it.amount}
                aria-label={`${i + 1}-masalliq miqdori`}
                onChange={(e) => setItem(i, { amount: e.target.value })}
              />
              <select className="input unit-select" value={it.unit} aria-label={`${i + 1}-masalliq birligi`} onChange={(e) => setItem(i, { unit: e.target.value })}>
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
              <RowTools
                i={i}
                n={value.items.length}
                label={it.name || `${i + 1}-masalliq`}
                onMove={(d) => onChange({ ...value, items: move(value.items, i, d) })}
                onRemove={() => onChange({ ...value, items: value.items.filter((_, k) => k !== i) })}
              />
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="btn btn-soft add-btn"
        onClick={() => onChange({ ...value, items: [...value.items, { key: key(), name: "", amount: "", unit: "g" }] })}
      >
        + Masalliq qo&apos;shish
      </button>

      <p className="label">Qadamlar ({value.steps.length})</p>
      {value.steps.length === 0 && <p className="muted small">Hali qadam yo&apos;q — tartib bilan yozing.</p>}
      <div className="edit-list">
        {value.steps.map((st, i) => (
          <div key={st.key} className="edit-item">
            <div className="edit-step-head">
              <span className="step-num">{i + 1}</span>
              <input
                className="input minutes-input"
                inputMode="numeric"
                placeholder="⏱ daq"
                value={st.minutes}
                aria-label={`${i + 1}-qadam daqiqasi (ixtiyoriy)`}
                onChange={(e) => setStep(i, { minutes: e.target.value.replace(/\D/g, "") })}
              />
              {st.minutes && <span className="muted small">daq</span>}
              <RowTools
                i={i}
                n={value.steps.length}
                label={`${i + 1}-qadam`}
                onMove={(d) => onChange({ ...value, steps: move(value.steps, i, d) })}
                onRemove={() => onChange({ ...value, steps: value.steps.filter((_, k) => k !== i) })}
              />
            </div>
            <textarea
              className="input textarea"
              rows={3}
              maxLength={600}
              placeholder="Nima qilish kerak?"
              value={st.text}
              aria-label={`${i + 1}-qadam matni`}
              onChange={(e) => setStep(i, { text: e.target.value })}
            />
          </div>
        ))}
      </div>
      <button
        type="button"
        className="btn btn-soft add-btn"
        onClick={() => onChange({ ...value, steps: [...value.steps, { key: key(), text: "", minutes: "" }] })}
      >
        + Qadam qo&apos;shish
      </button>
    </div>
  );
}
