"use client";
import { useCallback, useEffect, useState } from "react";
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
      <label className={`row check-row${it.bought ? " done" : ""}`}>
        <input type="checkbox" checked={it.bought} onChange={() => toggle(it)} />
        <span className="check-box" aria-hidden />
        <span className="row-main">
          <span className="row-title">{it.name}</span>
          {it.bought && it.boughtByName && <span className="muted small">Olindi — {it.boughtByName}</span>}
        </span>
        <span className="amount">{formatAmount(it.amount, it.unit)}</span>
      </label>
    </li>
  );

  return (
    <div className="page">
      <header className="page-head">
        <h1>🛒 Bozorlik</h1>
        {items && items.length > 0 && <p className="muted small">{todo.length} ta olish kerak{done.length ? ` · ${done.length} ta olingan` : ""}</p>}
      </header>
      {error && <p className="error">{error}</p>}
      {!items && !error && <ListSkeleton rows={6} emoji={false} />}

      {isCook && (
        <form className="shop-add" onSubmit={add}>
          <input className="input" placeholder="Masalliq qo'shish…" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} aria-label="Masalliq nomi" />
          <div className="edit-item-row shop-add-row">
            <input className="input amount-input" inputMode="decimal" placeholder="Miqdor" value={amount} disabled={unit === "ta'bga ko'ra"} onChange={(e) => setAmount(e.target.value)} aria-label="Miqdor" />
            <select className="input unit-select" value={unit} onChange={(e) => setUnit(e.target.value)} aria-label="Birlik">
              {UNITS.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
            <button className="btn btn-primary shop-add-btn" type="submit" disabled={busy || !name.trim()} aria-label="Ro'yxatga qo'shish">
              {busy ? "…" : "＋ Qo'shish"}
            </button>
          </div>
        </form>
      )}

      {items && items.length === 0 && (
        <div className="empty-state">
          <div className="empty-illus" aria-hidden>🛒</div>
          <p className="stage-title">Ro&apos;yxat bo&apos;sh</p>
          <p className="muted">
            Rejaga ovqat qo&apos;shilganda masalliqlar shu yerga avtomatik tushadi.
            {isCook ? " Yoki yuqoridan o'zingiz qo'shing." : ""}
          </p>
        </div>
      )}
      {items && items.length > 0 && todo.length === 0 && <p className="shop-all-done">🎉 Hammasi olindi!</p>}
      {todo.length > 0 && <ul className="list">{todo.map((it) => <Row key={it.key} it={it} />)}</ul>}
      {done.length > 0 && (
        <section className="group">
          <h2 className="group-title row-between">
            <span>Olinganlar ({done.length})</span>
            {isCook && (
              <button className="link-btn shop-clear" onClick={clear}>
                Ro&apos;yxatdan olib tashlash
              </button>
            )}
          </h2>
          <ul className="list">{done.map((it) => <Row key={it.key} it={it} />)}</ul>
        </section>
      )}
    </div>
  );
}