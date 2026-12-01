import type { Metadata } from "next";
import HistoryList from "@/components/HistoryList";

export const metadata: Metadata = { title: "Tarix — Ovqat tanla" };

export default function HistoryPage() {
  return <HistoryList />;
}
