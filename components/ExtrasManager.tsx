"use client";
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { EXTRA_KINDS, PRICES, SEASONS, extraKindOf, type ExtraKind, type PriceLevel, type SeasonKey } from "@/lib/constants";
import { api } from "@/lib/client";
import { confirmDialog, hapticNotify } from "@/lib/telegram";
import type { ExtraDTO } from "@/lib/types";
import Chip from "./Chip";
import { catClass } from "./ui";

/** Oilaning qo'shimchalari (oshpaz): Ichimlik / Meva / Desert — ro'yxat, qo'shish, o'zinikini o'chirish */
export default function ExtrasManager() {
  const [kind, setKind] = useState<ExtraKind>("ichimlik");
  const [items, setItems] = useState<ExtraDTO[] | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [season, setSeason] = useState<SeasonKey>("hamma");
  const [price, setPrice] = useState<PriceLevel>(2);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    setItems(null);
    setError("");
    api<ExtraDTO[]>(`/api/extras?kind=${kind}`)
      .then((d) => alive && setItems(d))
      .catch((e: Error) => {
        if (alive) {
          setItems([]);
          setError(e.message);
        }
      });
    return () => {
      alive = false;
    };
  }, [kind]);

  const add = async () => {
    const n = name.trim();
    if (!n || busy) return;
    setBusy(true);
    setError("");
    try {
      const e = await api<ExtraDTO>("/api/extras", { method: "POST", body: { kind, name: n, season, priceLevel: price } });
      setItems((l) => [e, ...(l ?? [])]);
      setName("");
      setAdding(false);
      hapticNotify("success");
    } catch (e) {
      setError((e as Error).message);
      hapticNotify("error");
    }
    setBusy(false);
  };

  const remove = async (x: ExtraDTO) => {
    if (!(await confirmDialog(`«${x.name}» o'chirilsinmi?`))) return;
    try {
      await api(`/api/extras/${x.id}`, { method: "DELETE" });
      setItems((l) => l && l.filter((y) => y.id !== x.id));
    } catch (e) {
      setError((e as Error).message);
      hapticNotify("error");
    }
  };

  const info = extraKindOf(kind);
  const own = (items ?? []).filter((x) => x.isOwn);
  const catalog = (items ?? []).filter((x) => !x.isOwn);

  return (
    <section className="ls-section ex-mgr" aria-label="Qo'shimchalar">
      <div className="ls-section-head">
        <h2 className="ls-eyebrow">Qo&apos;shimchalar</h2>
        {!adding && (
          <button className="ls-text-btn" onClick={() => setAdding(true)}>
            <Plus className="ico" aria-hidden /> Qo&apos;shish
          </button>
        )}
      </div>

      <div className="segments" role="tablist">
        {EXTRA_KINDS.map((k) => (
          <button key={k.key} role="tab" aria-selected={kind === k.key} className={`segment${kind === k.key ? " active" : ""}`} onClick={() => setKind(k.key)}>
            {k.label}
          </button>
        ))}
      </div>

      {adding && (
        <form
          className="ex-form"
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
        >
          <input className="input" placeholder={`${info?.label} nomi`} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} autoFocus aria-label="Nomi" />
          <div className="chips">
            {SEASONS.map((s) => (
              <Chip key={s.key} active={season === s.key} onClick={() => setSeason(s.key)}>
                {s.label}
              </Chip>
            ))}
          </div>
          <div className="chips">
            {PRICES.map((p) => (
              <Chip key={p.level} active={price === p.level} onClick={() => setPrice(p.level)}>
                {p.label}
              </Chip>
            ))}
          </div>
          <div className="ex-form-actions">
            <button type="button" className="ls-text-btn" onClick={() => setAdding(false)}>
              Bekor qilish
            </button>
            <button type="submit" className="hm-sm hm-tonal" disabled={!name.trim() || busy}>
              Saqlash
            </button>
          </div>
        </form>
      )}

      {error && <p className="ls-error">{error}</p>}

      {items === null ? (
        <ul className="flat-list" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <li key={i} className="ex-pick-row">
              <span className="skel ex-skel-dot" />
              <span className="skel ex-skel" style={{ width: `${45 + i * 15}%` }} />
            </li>
          ))}
        </ul>
      ) : items.length === 0 ? (
        <p className="ls-empty">Hali hech narsa yo&apos;q</p>
      ) : (
        <ul className="flat-list">
          {[...own, ...catalog].map((x) => (
            <li key={x.id} className={`ex-pick-row${x.isHidden ? " dim" : ""}`}>
              <span className="ex-pick-main static">
                <span className={`ex-dot ${catClass(kind)}`} aria-hidden>
                  {x.emoji || info?.emoji}
                </span>
                <span className="ex-text">
                  <span className="ex-name">{x.name}</span>
                  {x.isOwn && <span className="ex-sub">Oilamniki</span>}
                </span>
              </span>
              {x.isOwn && (
                <button className="iconbtn danger" aria-label={`${x.name}ni o'chirish`} onClick={() => remove(x)}>
                  <Trash2 className="ico" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
