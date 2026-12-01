"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { NO_REPEAT_DAYS, type HistoryDTO } from "@/lib/constants";
import { api, dayKey, dayLabel, timeLabel } from "@/lib/client";
import { confirmDialog, hapticNotify } from "@/lib/telegram";

export default function HistoryList() {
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

  const groups: { label: string; items: HistoryDTO[] }[] = [];
  if (items && now) {
    const byKey = new Map<string, HistoryDTO[]>();
    for (const h of items) {
      const k = dayKey(new Date(h.cookedAt));
      if (!byKey.has(k)) {
        byKey.set(k, []);
        groups.push({ label: dayLabel(new Date(h.cookedAt), now), items: byKey.get(k)! });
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
      {!items && !error && <p className="muted center pad">Yuklanmoqda…</p>}

      {items && items.length === 0 && (
        <div className="empty-state">
          <div className="big-emoji" aria-hidden>
            🍳
          </div>
          <p>Hali hech narsa yozilmagan.</p>
          <p className="muted small">Ovqat tanlab, &quot;Shuni qilaman ✅&quot; ni bosing.</p>
          <Link href="/" className="btn btn-primary">
            🎲 Ovqat tanlash
          </Link>
        </div>
      )}

      {groups.map((g) => (
        <section key={g.label} className="group">
          <h2 className="group-title">{g.label}</h2>
          <ul className="list">
            {g.items.map((h) => {
              const locked = h.dishId !== null && new Date(h.cookedAt).getTime() >= lockLimit;
              return (
                <li key={h.id} className="row">
                  <div className="row-main">
                    <span className="row-title">{h.dishName}</span>
                    <span className="muted small">
                      {timeLabel(new Date(h.cookedAt))}
                      {locked && ` · 🔒 ${NO_REPEAT_DAYS} kun random'da chiqmaydi`}
                      {h.dishId === null && " · ovqat o'chirilgan"}
                    </span>
                  </div>
                  <button className="icon-btn danger" aria-label={`${h.dishName} — o'chirish`} onClick={() => remove(h)}>
                    🗑️
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
