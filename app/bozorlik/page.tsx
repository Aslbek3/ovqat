import type { Metadata } from "next";
import ShoppingView from "@/components/ShoppingView";

export const metadata: Metadata = { title: "Bozorlik — Ovqat tanla" };

export default function ShoppingPage() {
  return <ShoppingView />;
}