import type { Metadata } from "next";
import MenuHub from "@/components/MenuHub";

export const metadata: Metadata = { title: "Menyu — Ovqat tanla" };

export default function MenuPage() {
  return <MenuHub />;
}
// Kontent Telegram avtorizatsiyasidan keyin mijozda chiqadi (AppProvider) — instant-navigation tekshiruvi bu yerda ma'no emas.
export const instant = false;
