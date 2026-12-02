"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Ban, CalendarPlus, ChevronDown, ChevronUp, Hand, Heart, RefreshCw, TriangleAlert } from "lucide-react";
import { categoryOf, seasonOf, type PickedDish } from "@/lib/constants";
import { hapticImpact, hapticSelect } from "@/lib/telegram";
import { CatCircle, MetaRow, catClass } from "./ui";

const THRESHOLD = 90; // px — shundan ko'p surilsa harakat bajariladi

/**
 * Natija kartasi ("lahza"). Chapga surish = "Boshqasi", o'ngga surish = "Rejaga qo'shish".
 * Surish paytida React qayta render qilinmaydi — transform va chekka nuri to'g'ridan-to'g'ri DOM'ga yoziladi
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
    <div className="hm-swipe">
      <article
        ref={card}
        className={`hm-moment ${catClass(dish.category)}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <span ref={leftHint} className="hm-edge left" aria-hidden>
          <span className="hm-edge-tag">
            <RefreshCw className="ico" /> Boshqasi
          </span>
        </span>
        <span ref={rightHint} className="hm-edge right" aria-hidden>
          <span className="hm-edge-tag">
            <CalendarPlus className="ico" /> Rejaga
          </span>
        </span>

        <div className="hm-moment-top">
          <button
            className={`iconbtn${dish.isFavorite ? " on" : ""}`}
            aria-pressed={dish.isFavorite}
            aria-label={dish.isFavorite ? "Sevimlilardan olib tashlash" : "Sevimlilarga qo'shish"}
            onClick={onFavorite}
          >
            <Heart className="ico" fill={dish.isFavorite ? "currentColor" : "none"} />
          </button>
          <CatCircle emoji={cat?.emoji ?? "🍽️"} category={dish.category} size={88} className="hm-moment-circle" />
          <button className="iconbtn" aria-label="Yoqmaydi — boshqa chiqmasin" onClick={onHide}>
            <Ban className="ico" />
          </button>
        </div>

        <h2 className="hm-moment-name">{dish.name}</h2>

        <div className="hm-moment-meta">
          <MetaRow time={dish.cookTime} servings={dish.servings} price={dish.priceLevel} />
          {dish.season !== "hamma" && season && <span className="hm-season">{season.label}</span>}
        </div>

        {(dish.missing.length > 0 || dish.dislikedBy.length > 0 || dish.wantedBy.length > 0) && (
          <div className="hm-lines">
            {dish.missing.length > 0 && <p className="hm-line">Yetishmaydi: {dish.missing.map((i) => i.name).join(", ")}</p>}
            {dish.dislikedBy.length > 0 && (
              <p className="hm-line">
                <TriangleAlert className="ico" /> {dish.dislikedBy.join(", ")} yemaydi
              </p>
            )}
            {dish.wantedBy.length > 0 && (
              <p className="hm-line">
                <Hand className="ico" /> {dish.wantedBy.join(", ")} xohlagan
              </p>
            )}
          </div>
        )}

        {dish.ingredients.length > 0 && (
          <div className="hm-ings-wrap">
            <button className="hm-fold-sm" aria-expanded={showIngs} onClick={() => setShowIngs((v) => !v)}>
              <span>Masalliqlar ({dish.ingredients.length})</span>
              {showIngs ? <ChevronUp className="ico" /> : <ChevronDown className="ico" />}
            </button>
            {showIngs && (
              <div className="hm-ings">
                {dish.ingredients.map((i) => (
                  <span key={i.id} className={`hm-ing${dish.missing.some((m) => m.id === i.id) ? " missing" : ""}`}>
                    {i.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <Link href={`/retsept/${dish.id}`} className="hm-recipe">
          <BookOpen className="ico" /> Retsept
        </Link>

        <p className="hm-tip">← Boshqasi · Rejaga →</p>
        <p className="hm-tip">Mos variantlar: {poolSize} ta</p>
      </article>
    </div>
  );
}
