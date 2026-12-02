import type { Metadata } from "next";
import CatalogAdmin from "@/components/CatalogAdmin";

export const metadata: Metadata = { title: "Asosiy katalog — Ovqat tanla" };

export default function CatalogPage() {
  return <CatalogAdmin />;
}
// Kontent Telegram avtorizatsiyasidan keyin mijozda chiqadi (AppProvider) — instant-navigation tekshiruvi bu yerda ma'no emas.
export const instant = false;
