import Home from "@/components/Home";

export default function HomePage() {
  return <Home />;
}

// Kontent Telegram avtorizatsiyasidan keyin mijozda chiqadi (AppProvider) — instant-navigation tekshiruvi bu yerda ma'no emas.
export const instant = false;
