import type { Metadata } from "next";
import DishManager from "@/components/DishManager";

export const metadata: Metadata = { title: "Ovqatlar — Ovqat tanla" };

export default function DishesPage() {
  return <DishManager />;
}
