import type { Metadata } from "next";
import StatsView from "@/components/StatsView";

export const metadata: Metadata = { title: "Statistika — Ovqat tanla" };

export default function StatsPage() {
  return <StatsView />;
}
// Kontent Telegram avtorizatsiyasidan keyin mijozda chiqadi (AppProvider) — instant-navigation tekshiruvi bu yerda ma'no emas.
export const instant = false;
