// Retsept seed formati (ixcham):
//   i (masalliqlar): "Nomi|miqdor|birlik"   — miqdor bo'sh bo'lsa: ta'bga ko'ra ("Tuz||ta'bga ko'ra")
//   q (qadamlar):    "Matn"  yoki  "daqiqa|Matn"  (daqiqa — taymer uchun)
//   s: necha kishilik (standart 4)
// Hamma miqdorlar 4 kishilik asosda.

export type SeedRecipe = { i: string[]; q: string[]; s?: number };

export const TUZ = "Tuz||ta'bga ko'ra";
export const MURCH = "Qora murch||ta'bga ko'ra";
export const ZIRA = "Zira|1|choy qoshiq";
export const KOKAT = "Ko'kat (shivit, kashnich)|1|bog'";
export const DAFNA = "Dafna yaprog'i|2|dona";
