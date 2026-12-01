"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { categoryOf, priceOf, seasonOf, type PickedDish } from "@/lib/constants";
import { hapticImpact, hapticSelect } from "@/lib/telegram";

const THRESHOLD = 90; // px — shundan ko'p surilsa harakat bajariladi

/**
 * Natija kartasi. Chapga surish = "Boshqasi", o'ngga surish = "Shuni qilaman".
 * Surish paytida React qayta render qilinmaydi — transform to'g'ridan-to'g'ri DOM'ga yoziladi
 * (sekin telefonlarda ham silliq bo'lishi uchun).
 */
export default function ResultCard({
  dish,
  poolSize,
  onAccept,
  onSkip,
  onFavorite,
  onHide,
}: {
  dish: PickedDish;
  poolSize: number;
  onAccept: () => void;
  onSkip: () => void;
  onFavorite: () => void;
  onHide: () => void;
}) {
  const card = useRef<HTMLElement>(null);
  const leftHint = useRef<HTMLSpanElement>(null);
  const rightHint = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ x: number; y: number; dx: number; active: boolean; crossed: boolean } | null>(null);
  const timers = useRef<number[]>([]);
  const [showIngs, setShowIngs] = useState(false);
  const cat = categoryOf(dish.category);
  const season = seasonOf(dish.season);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const paint = (dx: number, animate: boolean) => {
    const el = card.current;
    if (!el) return;
    el.style.transition = animate ? "transform 0.22s ease-out" : "none";
    el.style.transform = dx ? `translateX(${dx}px) rotate(${dx / 24}deg)` : "";
    const p = Math.min(Math.abs(dx) / THRESHOLD, 1);
    if (leftHint.current) leftHint.current.style.opacity = dx < 0 ? String(p) : "0";
    if (rightHint.current) rightHint.current.style.opacity = dx > 0 ? String(p) : "0";
  };

  const finish = (dir: "left" | "right") => {
    hapticImpact("medium");
    paint(dir === "left" ? -window.innerWidth : window.innerWidth, true);
    timers.current.push(
      window.setTimeout(() => (dir === "left" ? onSkip() : onAccept()), 180),
      // Agar karta joyida qolsa (masalan xato bo'lsa) — qaytarib qo'yamiz
      window.setTimeout(() => paint(0, true), 700),
    );
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button, a")) return;
    drag.current = { x: e.clientX, y: e.clientY, dx: 0, active: false, crossed: false };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.active) {
      // Vertikal harakat — sahifa skrolli, surishni boshlamaymiz
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        drag.current = null;
        return;
      }
      if (Math.abs(dx) < 8) return;
      d.active = true;
      card.current?.setPointerCapture(e.pointerId);
    }
    d.dx = dx;
    const crossed = Math.abs(dx) >= THRESHOLD;
    if (crossed !== d.crossed) {
      d.crossed = crossed;
      hapticSelect();
    }
    paint(dx, false);
  };

  const onPointerEnd = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.active) return;
    if (Math.abs(d.dx) >= THRESHOLD) finish(d.dx < 0 ? "left" : "right");
    else paint(0, true);
  };

  return (
    <div className="swipe-wrap">
      <span ref={leftHint} className="swipe-hint left" aria-hidden>
        <b>🔄</b>
        Boshqasi
      </span>
      <span ref={rightHint} className="swipe-hint right" aria-hidden>
        <b>📅</b>
        Rejaga
        <br />
        qo'shish
      </span>
      <article
        ref={card}
        className="dish-card"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <div className="card-top">
          <button
            className={`fav-btn${dish.isFavorite ? " on" : ""}`}
            aria-pressed={dish.isFavorite}
            aria-label={dish.isFavorite ? "Sevimlilardan olib tashlash" : "Sevimlilarga qo'shish"}
            onClick={onFavorite}
          >
            {dish.isFavorite ? "❤️" : "🤍"}
          </button>
          <div className="dish-emoji" aria-hidden>
            {cat?.emoji}
          </div>
          <button className="fav-btn" aria-label="Yoqmaydi — boshqa chiqmasin" onClick={onHide}>
            🚫
          </button>
        </div>

        <h2 className="dish-name">{dish.name}</h2>

        <div className="meta">
          <span className="pill">⏱ {dish.cookTime} daq</span>
          <span className="pill">👥 {dish.servings} kishi</span>
          <span className="pill">💰 {priceOf(dish.priceLevel).label}</span>
          <span className="pill">{cat?.label}</span>
          {dish.season !== "hamma" && (
            <span className="pill">
              {season?.emoji} {season?.label}
            </span>
          )}
        </div>

        {dish.missing.length > 0 && (
          <p className="missing">⚠️ Yetishmaydi: {dish.missing.map((i) => `${i.emoji} ${i.name}`).join(", ")}</p>
        )}

        {dish.dislikedBy.length > 0 && <p className="warn-line">⚠️ {dish.dislikedBy.join(", ")} yemaydi</p>}
        {dish.wantedBy.length > 0 && <p className="want-line">🙋 {dish.wantedBy.join(", ")} xohlagan</p>}

        {dish.ingredients.length > 0 && (
          <>
            <button className="ings-toggle" aria-expanded={showIngs} onClick={() => setShowIngs((v) => !v)}>
              Masalliqlar ({dish.ingredients.length}) <span aria-hidden>{showIngs ? "▲" : "▼"}</span>
            </button>
            {showIngs && (
              <div className="ings">
                {dish.ingredients.map((i) => (
                  <span key={i.id} className={`ing${dish.missing.some((m) => m.id === i.id) ? " ing-missing" : ""}`}>
                    {i.emoji} {i.name}
                  </span>
                ))}
              </div>
            )}
          </>
        )}

        <Link href={`/retsept/${dish.id}`} className="btn btn-soft recipe-btn">
          📖 Retsept
        </Link>

        <p className="muted small swipe-tip">← Boshqasi · surib tanlang · Rejaga qo'shish →</p>
        <p className="muted small">Mos variantlar: {poolSize} ta</p>
      </article>
    </div>
  );
}
