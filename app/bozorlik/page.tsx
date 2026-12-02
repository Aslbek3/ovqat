import type { Metadata } from "next";
import ShoppingView from "@/components/ShoppingView";

export const metadata: Metadata = { title: "Bozorlik — Ovqat tanla" };

export default function ShoppingPage() {
  return <ShoppingView />;
}
// Kontent Telegram avtorizatsiyasidan keyin mijozda chiqadi (AppProvider) — instant-navigation tekshiruvi bu yerda ma'no emas.
export const instant = false;
