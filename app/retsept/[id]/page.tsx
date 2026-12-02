import type { Metadata } from "next";
import { Suspense } from "react";
import RecipeView from "@/components/RecipeView";
import { RecipeSkeleton } from "@/components/Skeleton";

export const metadata: Metadata = { title: "Retsept — Ovqat tanla" };

// id so'rov vaqtida ma'lum bo'ladi — statik qobiqda skeleton ko'rinadi
export default function RecipePage({ params }: PageProps<"/retsept/[id]">) {
  return (
    <Suspense fallback={<RecipeSkeleton />}>
      <RecipeLoader params={params} />
    </Suspense>
  );
}

async function RecipeLoader({ params }: { params: PageProps<"/retsept/[id]">["params"] }) {
  const { id } = await params;
  return <RecipeView id={Number(id)} />;
}

// Kontent Telegram avtorizatsiyasidan keyin mijozda chiqadi (AppProvider) — instant-navigation tekshiruvi bu yerda ma'no emas.
export const instant = false;
