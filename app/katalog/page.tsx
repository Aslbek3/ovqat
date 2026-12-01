import type { Metadata } from "next";
import CatalogAdmin from "@/components/CatalogAdmin";

export const metadata: Metadata = { title: "Asosiy katalog — Ovqat tanla" };

export default function CatalogPage() {
  return <CatalogAdmin />;
}