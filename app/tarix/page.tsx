import type { Metadata } from "next";
import HistoryList from "@/components/HistoryList";

export const metadata: Metadata = { title: "Tarix — Ovqat tanla" };

export default function HistoryPage() {
  return <HistoryList />;
}

// Kontent Telegram avtorizatsiyasidan keyin mijozda chiqadi (AppProvider) — instant-navigation tekshiruvi bu yerda ma'no emas.
export const instant = false;
