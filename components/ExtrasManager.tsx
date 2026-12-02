"use client";
import { useEffect, useState } from "react";
import { EXTRA_KINDS, PRICES, SEASONS, extraKindOf, type ExtraKind, type PriceLevel, type SeasonKey } from "@/lib/constants";
import { api } from "@/lib/client";
import { confirmDialog, hapticNotify } from "@/lib/telegram";
import type { ExtraDTO } from "@/lib/types";
import Chip from "./Chip";

/** Oilaning qo'shimchalari (oshpaz): Ichimlik / Meva / Desert — ro'yxat, qo'shish, o'zinikini o'chirish */
export default function ExtrasManager() {
  const [kind, setKind] = useState<ExtraKind>("ichimlik");
  const [items, setItems] = useState<ExtraDTO[] | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState(false);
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
  const full = [...own, ...catalog];
  const CAP = 6;
  const shown = all ? full : full.slice(0, CAP);

  return (
    <section className="group ex-mgr" aria-label="Qo'shimchalar">
      <div className="row-between">
        <button className="ex-toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <span className="group-title">Qo&apos;shimchalar</span>
          <span className="muted small">{open ? "Yopish ▴" : "Ko'rsatish ▾"}</span>
        </button>
        {open && !adding && (
          <button className="link-btn" onClick={() => setAdding(true)}>
            ➕ Qo&apos;shish
          </button>
        )}
      </div>
      {!open && <p className="muted small">Ichimlik, meva va desertlar ro&apos;yxati: ko&apos;ring yoki o&apos;zingiznikini qo&apos;shing.</p>}

      {open && (
        <>
      <div className="segments" role="tablist">
        {EXTRA_KINDS.map((k) => (
          <button key={k.key} role="tab" aria-selected={kind === k.key} className={`segment${kind === k.key ? " active" : ""}`} onClick={() => { setKind(k.key); setAll(false); }}>
            {k.emoji} {k.label}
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
            <button type="button" className="link-btn" onClick={() => setAdding(false)}>
              Bekor qilish
            </button>
            <button type="submit" className="btn btn-primary" disabled={!name.trim() || busy}>
              Saqlash
            </button>
          </div>
        </form>
      )}

      {error && <p className="error">{error}</p>}

      {items === null ? (
        <p className="muted small" aria-busy="true">Yuklanmoqda...</p>
      ) : items.length === 0 ? (
        <p className="muted small">Hali hech narsa yo&apos;q</p>
      ) : (
        <ul className="list">
          {shown.map((x) => (
            <li key={x.id} className={`row${x.isHidden ? " ex-dim" : ""}`}>
              <span className="row-emoji" aria-hidden>
                {x.emoji || info?.emoji}
              </span>
              <span className="row-main">
                <span className="row-title">{x.name}</span>
                {x.isOwn && <span className="muted small">Oilamniki</span>}
              </span>
              {x.isOwn && (
                <button className="icon-btn danger" aria-label={`${x.name}ni o'chirish`} onClick={() => remove(x)}>
                  🗑
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {full.length > CAP && (
        <button className="link-btn" onClick={() => setAll((v) => !v)}>
          {all ? "Kamroq ko'rsatish" : `Hammasini ko'rish (${full.length})`}
        </button>
      )}
        </>
      )}
    </section>
  );
}
