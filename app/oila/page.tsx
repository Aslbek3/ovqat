import type { Metadata } from "next";
import FamilyView from "@/components/FamilyView";

export const metadata: Metadata = { title: "Oila — Ovqat tanla" };

export default function FamilyPage() {
  return <FamilyView />;
}
// Kontent Telegram avtorizatsiyasidan keyin mijozda chiqadi (AppProvider) — instant-navigation tekshiruvi bu yerda ma'no emas.
export const instant = false;
