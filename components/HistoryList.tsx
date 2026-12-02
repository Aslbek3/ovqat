"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChefHat, Lock, Trash2 } from "lucide-react";
import { CatCircle } from "./ui";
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
      <header className="ls-head">
        <div>
          <h1>Tarix</h1>
          {items && items.length > 0 && <p className="ls-hint">Jami: {items.length} ta yozuv</p>}
        </div>
      </header>

      {error && <p className="ls-error">{error}</p>}

      {!items && !error && (
        <section className="ls-group">
          <Skel w={90} h={14} />
          <ListSkeleton rows={5} />
        </section>
      )}

      {items && items.length === 0 && (
        <p className="ls-empty">
          Hali hech narsa yo&apos;q. <Link href="/">Ovqat tanlash</Link>
        </p>
      )}

      {groups.map((g) => (
        <section key={g.key} className="ls-group">
          <h2 className="ls-eyebrow">{g.label}</h2>
          <ul className="ls-list">
            {g.items.map((h) => {
              const locked = h.dishId !== null && new Date(h.cookedAt).getTime() >= lockLimit;
              const cat = h.category ? categoryOf(h.category) : null;
              return (
                <li key={h.id} className="ls-row">
                  <CatCircle size={36} emoji={cat?.emoji ?? "🍽️"} category={h.category} />
                  <div className="ls-main">
                    <span className="ls-title">{h.dishName}</span>
                    <span className="ls-sub">
                      {timeLabel(new Date(h.cookedAt))}
                      {h.cookName && <><span aria-hidden>·</span><ChefHat className="ico" aria-hidden />{h.cookName}</>}
                      {h.dishId === null && " · ovqat o'chirilgan"}
                    </span>
                    {locked && <span className="ls-sub"><Lock className="ico" aria-hidden />{NO_REPEAT_DAYS} kun chiqmaydi</span>}
                  </div>
                  {isCook && (
                    <button className="iconbtn danger" aria-label={`${h.dishName} — o'chirish`} onClick={() => remove(h)}>
                      <Trash2 className="ico" aria-hidden />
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
