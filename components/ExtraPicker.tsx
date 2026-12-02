"use client";
import { useEffect, useMemo, useState } from "react";
import { Hand, Heart, Plus, Search, X } from "lucide-react";
import { extraKindOf, type ExtraKind } from "@/lib/constants";
import { api, normalize } from "@/lib/client";
import { hapticImpact } from "@/lib/telegram";
import type { ExtraDTO } from "@/lib/types";
import { useApp } from "./AppProvider";
import { catClass } from "./ui";

/** Qo'shimcha tanlash oynasi (pastdan chiqadi): qidiruv, sevimlilar tepada, yashirinlar xira, "xohlayman" */
export default function ExtraPicker({
  kind,
  selectedId,
  onPick,
  onClose,
}: {
  kind: ExtraKind;
  selectedId: number | null;
  onPick: (e: ExtraDTO) => void;
  onClose: () => void;
}) {
  const { me, isCook } = useApp();
  const info = extraKindOf(kind);
  const [items, setItems] = useState<ExtraDTO[] | null>(null);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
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

  const list = useMemo(() => {
    const n = normalize(q);
    return (items ?? [])
      .filter((x) => !n || normalize(x.name).includes(n))
      .sort((a, b) => Number(a.isHidden) - Number(b.isHidden) || Number(b.isFavorite) - Number(a.isFavorite) || a.name.localeCompare(b.name, "uz"));
  }, [items, q]);

  const myName = me.user.name;
  const wish = async (x: ExtraDTO) => {
    hapticImpact("light");
    const on = !x.wishedByMe;
    const patch = (e: ExtraDTO): ExtraDTO =>
      e.id === x.id ? { ...e, wishedByMe: on, wantedBy: on ? [...e.wantedBy, myName] : e.wantedBy.filter((n) => n !== myName) } : e;
    setItems((l) => l && l.map(patch));
    try {
      await api("/api/wishes", { method: on ? "POST" : "DELETE", body: { dishId: x.id } });
    } catch (e) {
      setItems((l) => l && l.map((y) => (y.id === x.id ? x : y)));
      setError((e as Error).message);
    }
  };

  const add = async () => {
    const n = name.trim();
    if (!n || busy) return;
    setBusy(true);
    setError("");
    try {
      onPick(await api<ExtraDTO>("/api/extras", { method: "POST", body: { kind, name: n } }));
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet ex-sheet" role="dialog" aria-label={info?.label} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{info?.label}</h2>
          <button className="iconbtn" aria-label="Yopish" onClick={onClose}>
            <X className="ico" />
          </button>
        </div>

        <label className="ex-search">
          <Search className="ico" aria-hidden />
          <input className="input" type="search" placeholder="Qidirish" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Qidirish" />
        </label>

        {items === null ? (
          <ul className="flat-list" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <li key={i} className="ex-pick-row">
                <span className="skel ex-skel-dot" />
                <span className="skel ex-skel" style={{ width: `${50 + i * 10}%` }} />
              </li>
            ))}
          </ul>
        ) : list.length === 0 ? (
          <p className="ex-hint">{q ? "Topilmadi" : "Hali hech narsa yo'q"}</p>
        ) : (
          <ul className="flat-list">
            {list.map((x) => (
              <li key={x.id} className={`ex-pick-row${x.isHidden ? " dim" : ""}${x.id === selectedId ? " sel" : ""}`}>
                <button className="ex-pick-main" aria-pressed={x.id === selectedId} onClick={() => onPick(x)}>
                  <span className={`ex-dot ${catClass(kind)}`} aria-hidden>
                    {x.emoji || info?.emoji}
                  </span>
                  <span className="ex-text">
                    <span className="ex-name">{x.name}</span>
                    {x.wantedBy.length > 0 && <span className="ex-sub">Xohlaydi: {x.wantedBy.join(", ")}</span>}
                  </span>
                  {x.isFavorite && <Heart className="ico ex-fav" fill="currentColor" aria-label="Sevimli" />}
                </button>
                <button className={`iconbtn${x.wishedByMe ? " on" : ""}`} aria-pressed={x.wishedByMe} aria-label={x.wishedByMe ? "Xohlamayman" : "Xohlayman"} onClick={() => wish(x)}>
                  <Hand className="ico" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {error && <p className="error">{error}</p>}

        {isCook &&
          (adding ? (
            <form
              className="ex-add"
              onSubmit={(e) => {
                e.preventDefault();
                void add();
              }}
            >
              <input className="input" placeholder="Nomi" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} autoFocus aria-label="Yangi qo'shimcha nomi" />
              <button className="hm-sm hm-tonal" type="submit" disabled={!name.trim() || busy}>
                Qo&apos;shish
              </button>
            </form>
          ) : (
            <button className="hm-textbtn" onClick={() => setAdding(true)}>
              <Plus className="ico" aria-hidden /> Yangi qo&apos;shish
            </button>
          ))}
      </div>
    </div>
  );
}
