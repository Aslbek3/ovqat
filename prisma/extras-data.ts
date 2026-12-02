// 7-bosqich: dasturxon qo'shimchalari katalogi (ichimlik / meva / desert).
// Har biri Dish qatori (groupId = null). Retsept masalliqlari ixtiyoriy — bozorlikka tushadi (4 kishilik asosda).
// Birliklar lib/recipe.ts UNITS dan; "ta'bga ko'ra" miqdorsiz.
import type { ExtraKind, PriceLevel, SeasonKey } from "../lib/constants";

export type ExtraSeed = {
  name: string;
  kind: ExtraKind;
  season: SeasonKey;
  priceLevel: PriceLevel;
  /** Daqiqada (kichik) */
  cookTime: number;
  emoji: string;
  ingredients?: { name: string; amount: number | null; unit: string }[];
};

const ing = (name: string, amount: number | null, unit: string) => ({ name, amount, unit });

export const EXTRAS: ExtraSeed[] = [
  // ---------------- Ichimliklar ----------------
  { name: "Ko'k choy", kind: "ichimlik", season: "hamma", priceLevel: 1, cookTime: 5, emoji: "🍵", ingredients: [ing("Ko'k choy", 2, "choy qoshiq")] },
  { name: "Qora choy", kind: "ichimlik", season: "hamma", priceLevel: 1, cookTime: 5, emoji: "☕", ingredients: [ing("Qora choy", 2, "choy qoshiq")] },
  { name: "Limonli choy", kind: "ichimlik", season: "hamma", priceLevel: 1, cookTime: 7, emoji: "🍋", ingredients: [ing("Qora choy", 2, "choy qoshiq"), ing("Limon", 1, "dona")] },
  { name: "Yalpizli choy", kind: "ichimlik", season: "yoz", priceLevel: 1, cookTime: 7, emoji: "🌿", ingredients: [ing("Ko'k choy", 2, "choy qoshiq"), ing("Yalpiz", 1, "bog'")] },
  { name: "Na'matak choyi", kind: "ichimlik", season: "qish", priceLevel: 1, cookTime: 15, emoji: "🌹", ingredients: [ing("Na'matak", 100, "g"), ing("Asal", 2, "osh qoshiq")] },
  { name: "Qahva", kind: "ichimlik", season: "hamma", priceLevel: 2, cookTime: 5, emoji: "☕", ingredients: [ing("Qahva", 4, "choy qoshiq")] },
  { name: "Kakao", kind: "ichimlik", season: "qish", priceLevel: 2, cookTime: 10, emoji: "🍫", ingredients: [ing("Sut", 800, "ml"), ing("Kakao", 4, "choy qoshiq"), ing("Shakar", 4, "choy qoshiq")] },
  { name: "Sut", kind: "ichimlik", season: "hamma", priceLevel: 1, cookTime: 2, emoji: "🥛", ingredients: [ing("Sut", 800, "ml")] },
  { name: "Kompot", kind: "ichimlik", season: "hamma", priceLevel: 1, cookTime: 25, emoji: "🍹", ingredients: [ing("Quritilgan meva", 300, "g"), ing("Shakar", 100, "g")] },
  { name: "Ayron", kind: "ichimlik", season: "yoz", priceLevel: 1, cookTime: 5, emoji: "🥛", ingredients: [ing("Qatiq", 500, "ml"), ing("Ko'kat", 1, "bog'")] },
  { name: "Qatiq", kind: "ichimlik", season: "yoz", priceLevel: 1, cookTime: 2, emoji: "🥣", ingredients: [ing("Qatiq", 800, "ml")] },
  { name: "Mevali sharbat", kind: "ichimlik", season: "hamma", priceLevel: 2, cookTime: 5, emoji: "🧃", ingredients: [ing("Sharbat", 1000, "ml")] },
  { name: "Uzvar", kind: "ichimlik", season: "qish", priceLevel: 1, cookTime: 30, emoji: "🍯", ingredients: [ing("Quritilgan meva", 300, "g"), ing("Asal", 2, "osh qoshiq")] },
  { name: "Mors", kind: "ichimlik", season: "yoz", priceLevel: 1, cookTime: 15, emoji: "🫐", ingredients: [ing("Rezavor meva", 300, "g"), ing("Shakar", 100, "g")] },
  { name: "Limonad", kind: "ichimlik", season: "yoz", priceLevel: 1, cookTime: 10, emoji: "🍋", ingredients: [ing("Limon", 3, "dona"), ing("Shakar", 100, "g"), ing("Yalpiz", 1, "bog'")] },

  // ---------------- Mevalar ----------------
  { name: "Olma", kind: "meva", season: "hamma", priceLevel: 1, cookTime: 2, emoji: "🍎", ingredients: [ing("Olma", 4, "dona")] },
  { name: "Anor", kind: "meva", season: "qish", priceLevel: 2, cookTime: 5, emoji: "🍎", ingredients: [ing("Anor", 2, "dona")] },
  { name: "Xurmo", kind: "meva", season: "qish", priceLevel: 2, cookTime: 2, emoji: "🟠", ingredients: [ing("Xurmo", 4, "dona")] },
  { name: "Mandarin", kind: "meva", season: "qish", priceLevel: 2, cookTime: 2, emoji: "🍊", ingredients: [ing("Mandarin", 8, "dona")] },
  { name: "Apelsin", kind: "meva", season: "qish", priceLevel: 2, cookTime: 3, emoji: "🍊", ingredients: [ing("Apelsin", 4, "dona")] },
  { name: "Uzum", kind: "meva", season: "yoz", priceLevel: 2, cookTime: 2, emoji: "🍇", ingredients: [ing("Uzum", 600, "g")] },
  { name: "Qovun", kind: "meva", season: "yoz", priceLevel: 2, cookTime: 5, emoji: "🍈", ingredients: [ing("Qovun", 1, "dona")] },
  { name: "Tarvuz", kind: "meva", season: "yoz", priceLevel: 2, cookTime: 5, emoji: "🍉", ingredients: [ing("Tarvuz", 1, "dona")] },
  { name: "Nok", kind: "meva", season: "hamma", priceLevel: 2, cookTime: 2, emoji: "🍐", ingredients: [ing("Nok", 4, "dona")] },
  { name: "Banan", kind: "meva", season: "hamma", priceLevel: 2, cookTime: 2, emoji: "🍌", ingredients: [ing("Banan", 4, "dona")] },
  { name: "Behi", kind: "meva", season: "qish", priceLevel: 2, cookTime: 5, emoji: "🍐", ingredients: [ing("Behi", 2, "dona")] },
  { name: "Shaftoli", kind: "meva", season: "yoz", priceLevel: 2, cookTime: 2, emoji: "🍑", ingredients: [ing("Shaftoli", 4, "dona")] },
  { name: "O'rik", kind: "meva", season: "yoz", priceLevel: 1, cookTime: 2, emoji: "🍑", ingredients: [ing("O'rik", 500, "g")] },
  { name: "Olxo'ri", kind: "meva", season: "yoz", priceLevel: 1, cookTime: 2, emoji: "🫐", ingredients: [ing("Olxo'ri", 500, "g")] },
  { name: "Anjir", kind: "meva", season: "yoz", priceLevel: 3, cookTime: 2, emoji: "🟣", ingredients: [ing("Anjir", 8, "dona")] },
  { name: "Quritilgan mevalar", kind: "meva", season: "qish", priceLevel: 2, cookTime: 2, emoji: "🌰", ingredients: [ing("Quritilgan meva", 300, "g")] },

  // ---------------- Desertlar ----------------
  { name: "Muzqaymoq", kind: "desert", season: "yoz", priceLevel: 2, cookTime: 2, emoji: "🍨", ingredients: [ing("Muzqaymoq", 4, "dona")] },
  { name: "Halvo", kind: "desert", season: "hamma", priceLevel: 2, cookTime: 30, emoji: "🍮", ingredients: [ing("Un", 200, "g"), ing("Shakar", 150, "g"), ing("Sariyog'", 100, "g")] },
  { name: "Kunjutli xalva", kind: "desert", season: "hamma", priceLevel: 2, cookTime: 2, emoji: "🍬", ingredients: [ing("Xalva", 300, "g")] },
  { name: "Parvarda", kind: "desert", season: "hamma", priceLevel: 1, cookTime: 2, emoji: "🍬", ingredients: [ing("Parvarda", 200, "g")] },
  { name: "Chak-chak", kind: "desert", season: "qish", priceLevel: 2, cookTime: 40, emoji: "🍯", ingredients: [ing("Un", 300, "g"), ing("Tuxum", 3, "dona"), ing("Asal", 150, "g")] },
  { name: "Novvot", kind: "desert", season: "hamma", priceLevel: 1, cookTime: 2, emoji: "🍬", ingredients: [ing("Novvot", 200, "g")] },
  { name: "Tort", kind: "desert", season: "hamma", priceLevel: 3, cookTime: 60, emoji: "🍰", ingredients: [ing("Un", 300, "g"), ing("Tuxum", 4, "dona"), ing("Shakar", 200, "g"), ing("Qaymoq", 400, "ml")] },
  { name: "Pishiriq", kind: "desert", season: "hamma", priceLevel: 2, cookTime: 35, emoji: "🧁", ingredients: [ing("Un", 300, "g"), ing("Tuxum", 2, "dona"), ing("Shakar", 100, "g"), ing("Sariyog'", 100, "g")] },
  { name: "Mevali salat", kind: "desert", season: "yoz", priceLevel: 2, cookTime: 10, emoji: "🍓", ingredients: [ing("Olma", 2, "dona"), ing("Banan", 2, "dona"), ing("Qatiq", 200, "ml"), ing("Asal", 2, "osh qoshiq")] },
  { name: "Shirin qatlama", kind: "desert", season: "hamma", priceLevel: 2, cookTime: 40, emoji: "🥞", ingredients: [ing("Un", 400, "g"), ing("Shakar", 100, "g"), ing("Sariyog'", 100, "g")] },
  { name: "Sumalak", kind: "desert", season: "qish", priceLevel: 1, cookTime: 60, emoji: "🥣", ingredients: [ing("Un", 300, "g"), ing("Bug'doy ko'kati", 500, "g")] },
  { name: "Asal bilan yong'oq", kind: "desert", season: "qish", priceLevel: 3, cookTime: 3, emoji: "🥜", ingredients: [ing("Yong'oq", 200, "g"), ing("Asal", 3, "osh qoshiq")] },
  { name: "Pechenye", kind: "desert", season: "hamma", priceLevel: 1, cookTime: 2, emoji: "🍪", ingredients: [ing("Pechenye", 300, "g")] },
  { name: "Shokolad", kind: "desert", season: "qish", priceLevel: 2, cookTime: 2, emoji: "🍫", ingredients: [ing("Shokolad", 2, "dona")] },
  { name: "Sutli puding", kind: "desert", season: "hamma", priceLevel: 1, cookTime: 20, emoji: "🍮", ingredients: [ing("Sut", 500, "ml"), ing("Shakar", 80, "g"), ing("Tuxum", 2, "dona")] },
];
