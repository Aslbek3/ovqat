import type { Metadata } from "next";
import WeekMenu from "@/components/WeekMenu";

export const metadata: Metadata = { title: "Haftalik menyu — Ovqat tanla" };

export default function WeekPage() {
  return <WeekMenu />;
}