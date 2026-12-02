import type { Metadata } from "next";
import WeekMenu from "@/components/WeekMenu";

export const metadata: Metadata = { title: "Haftalik menyu — Ovqat tanla" };

export default function WeekPage() {
  return <WeekMenu />;
}
// Kontent Telegram avtorizatsiyasidan keyin mijozda chiqadi (AppProvider) — instant-navigation tekshiruvi bu yerda ma'no emas.
export const instant = false;
