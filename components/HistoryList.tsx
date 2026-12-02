"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { NO_REPEAT_DAYS, categoryOf } from "@/lib/constants";
import type { HistoryDTO } from "@/lib/types";
import { useApp } from "./AppProvider";
import { api } from "@/lib/client";
import { dayKey, dayLabel, timeLabel } from "@/lib/dates";
import { confirmDialog, hapticNotify } from "@/lib/telegram";
import { ListSkeleton, Skel } from "./Skeleton";

export default function HistoryList() {
  const { isCook } = useApp();
  const [items, setItems] = useState<HistoryDTO[] | null>(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState<Date | null>(null);

  // Sahifa har ko'ringanda yangilanadi (Next Activity effektlarni qayta ishga tushiradi)
  useEffect(() => {
    setNow(new Date());
    api<HistoryDTO[]>("/api/history")
      .then(setItems)
      .catch((e: Error) => setError(e.message));
  }, []);

  const remove = async (h: HistoryDTO) => {
    if (!(await confirmDialog(`"${h.dishName}" yozuvini o'chirasizmi?`))) return;
    try {
      await api(`/api/history/${h.id}`, { method: "DELETE" });
      setItems((list) => list?.filter((x) => x.id !== h.id) ?? null);
      hapticNotify("success");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const groups: { key: string; label: string; items: HistoryDTO[] }[] = [];
  if (items && now) {
    const byKey = new Map<string, HistoryDTO[]>();
    for (const h of items) {
      const k = dayKey(new Date(h.cookedAt));
      if (!byKey.has(k)) {
        byKey.set(k, []);
        groups.push({ key: k, label: dayLabel(new Date(h.cookedAt), now), items: byKey.get(k)! });
      }
      byKey.get(k)!.push(h);
    }
  }
  const lockLimit = now ? now.getTime() - NO_REPEAT_DAYS * 864e5 : 0;

  return (
    <div className="page">
      <header className="page-head">
        <h1>📜 Tarix</h1>
        {items && items.length > 0 && <p className="muted small">Jami: {items.length} ta yozuv</p>}
      </header>

      {error && <p className="error">{error}</p>}

      {!items && !error && (
        <section className="group">
          <Skel w={90} h={14} />
          <ListSkeleton rows={5} />
        </section>
      )}

      {items && items.length === 0 && (
        <div className="empty-state">
          <div className="empty-illus" aria-hidden>
            🍳
          </div>
          <p className="stage-title">Hali hech narsa yo&apos;q</p>
          <p className="muted">
            Ovqat tanlab, &quot;Shuni qilaman ✅&quot; ni bosing —<br />
            shu yerda kunma-kun yig&apos;ilib boradi.
          </p>
          <Link href="/" className="btn btn-primary">
            🎲 Ovqat tanlash
          </Link>
        </div>
      )}

      {groups.map((g) => (
        <section key={g.key} className="group">
          <h2 className="group-title">{g.label}</h2>
          <ul className="list">
            {g.items.map((h) => {
              const locked = h.dishId !== null && new Date(h.cookedAt).getTime() >= lockLimit;
              const cat = h.category ? categoryOf(h.category) : null;
              return (
                <li key={h.id} className="row">
                  <span className="row-emoji" aria-hidden>
                    {cat?.emoji ?? "🍽️"}
                  </span>
                  <div className="row-main">
                    <span className="row-title">{h.dishName}</span>
                    <span className="muted small">
                      {timeLabel(new Date(h.cookedAt))}
                      {locked && ` · 🔒 ${NO_REPEAT_DAYS} kun chiqmaydi`}
                      {h.cookName && ` · 👩‍🍳 ${h.cookName}`}
                      {h.dishId === null && " · ovqat o'chirilgan"}
                    </span>
                  </div>
                  {isCook && (
                    <button className="icon-btn danger" aria-label={`${h.dishName} — o'chirish`} onClick={() => remove(h)}>
                      🗑️
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
