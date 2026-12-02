"use client";
import { useCallback, useEffect, useState } from "react";
import { Check, Plus } from "lucide-react";
import { ListSkeleton } from "./Skeleton";
import { useApp } from "./AppProvider";
import { api } from "@/lib/client";
import { formatAmount, UNITS } from "@/lib/recipe";
import { confirmDialog, hapticNotify, hapticSelect } from "@/lib/telegram";
import type { ShopItemDTO } from "@/lib/types";

export default function ShoppingView() {
  const { isCook } = useApp();
  const [items, setItems] = useState<ShopItemDTO[] | null>(null);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [unit, setUnit] = useState("g");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await api<ShopItemDTO[]>("/api/shopping"));
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  // Oddiy polling: ko'rinib turganda har 6 soniyada
  useEffect(() => {
    load();
    const iv = setInterval(() => document.visibilityState === "visible" && load(), 6000);
    return () => clearInterval(iv);
  }, [load]);

  const toggle = async (it: ShopItemDTO) => {
    hapticSelect();
    setItems((list) => list?.map((x) => (x.key === it.key ? { ...x, bought: !x.bought } : x)) ?? null);
    try {
      setItems(await api<ShopItemDTO[]>("/api/shopping", { method: "PATCH", body: { ids: it.ids, bought: !it.bought } }));
    } catch (e) {
      setError((e as Error).message);
      load();
    }
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      setItems(await api<ShopItemDTO[]>("/api/shopping", { method: "POST", body: { name, amount, unit } }));
      setName("");
      setAmount("");
      hapticNotify("success");
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  };

  const clear = async () => {
    if (!(await confirmDialog("Olingan masalliqlar ro'yxatdan tozalansinmi?"))) return;
    try {
      setItems(await api<ShopItemDTO[]>("/api/shopping", { method: "DELETE", body: { clearBought: true } }));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const todo = items?.filter((i) => !i.bought) ?? [];
  const done = items?.filter((i) => i.bought) ?? [];

  const Row = ({ it }: { it: ShopItemDTO }) => (
    <li>
      <label className={`ls-check${it.bought ? " done" : ""}`}>
        <input type="checkbox" checked={it.bought} onChange={() => toggle(it)} />
        <span className="ls-box" aria-hidden><Check className="ico" /></span>
        <span className="ls-main">
          <span className="ls-title">{it.name}</span>
          {it.bought && it.boughtByName && <span className="ls-sub">Olindi — {it.boughtByName}</span>}
        </span>
        <span className="ls-amount">{formatAmount(it.amount, it.unit)}</span>
      </label>
    </li>
  );

  return (
    <div className="page">
      <header className="ls-head">
        <div>
        <h1>Bozorlik</h1>
        {items && <p className="ls-hint">{todo.length} ta olish kerak{done.length ? ` · ${done.length} ta olingan` : ""}</p>}
        </div>
      </header>
      {error && <p className="ls-error">{error}</p>}
      {!items && !error && <ListSkeleton rows={6} emoji={false} />}

      {isCook && (
        <form className="ls-add" onSubmit={add}>
          <input className="input ls-name" placeholder="Masalliq qo'shish…" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} aria-label="Masalliq nomi" />
            <input className="input ls-amt" inputMode="decimal" placeholder="Miqdor" value={amount} disabled={unit === "ta'bga ko'ra"} onChange={(e) => setAmount(e.target.value)} aria-label="Miqdor" />
            <select className="input ls-unit" value={unit} onChange={(e) => setUnit(e.target.value)} aria-label="Birlik">
              {UNITS.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
            <button className="iconbtn" type="submit" aria-label="Qo'shish" disabled={busy || !name.trim()}>
              <Plus className="ico" aria-hidden />
            </button>
        </form>
      )}

      {items && items.length === 0 && (
        <p className="ls-empty">Ro&apos;yxat bo&apos;sh. Rejaga ovqat qo&apos;shilganda masalliqlar shu yerga tushadi.</p>
      )}
      {todo.length > 0 && <ul className="ls-list">{todo.map((it) => <Row key={it.key} it={it} />)}</ul>}
      {done.length > 0 && (
        <section className="ls-section">
          <div className="ls-section-head">
            <h2 className="ls-eyebrow">Olinganlar</h2>
            {isCook && (
              <button className="ls-text-btn" onClick={clear}>
                Tozalash
              </button>
            )}
          </div>
          <ul className="ls-list">{done.map((it) => <Row key={it.key} it={it} />)}</ul>
        </section>
      )}
    </div>
  );
}