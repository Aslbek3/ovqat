import type { Metadata } from "next";
import DishManager from "@/components/DishManager";

export const metadata: Metadata = { title: "Ovqatlar — Ovqat tanla" };

export default function DishesPage() {
  return <DishManager />;
}

// Kontent Telegram avtorizatsiyasidan keyin mijozda chiqadi (AppProvider) — instant-navigation tekshiruvi bu yerda ma'no emas.
export const instant = false;
