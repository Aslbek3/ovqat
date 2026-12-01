// Narx darajasi: 1 = arzon, 2 = o'rtacha, 3 = qimmat.
// Asosiy qoida masalliqqa qarab: go'sht/baliq → 3; tovuq/kolbasa/pishloq/zamburug'/tvorog → 2; qolgani → 1.
// Istisnolar: go'sht oz ishlatiladigan (qiyma, sho'rva, xamirli) taomlar → 2.

const LEVEL3 = ["go'sht", "baliq"];
const LEVEL2 = ["tovuq", "kolbasa", "pishloq", "zamburug'", "tvorog"];

/** Go'shtli, lekin go'sht oz yoki arzon qismi ishlatiladigan taomlar — "o'rtacha" */
const MEAT_BUT_MID = new Set([
  "Mastava", "Moshxo'rda", "Moshkichiri", "Shavla", "Frikadelli sho'rva", "Borsh", "Shchi (karam sho'rva)",
  "No'xat sho'rva", "Loviya sho'rva", "Kotlet va pyure", "Tefteli", "Golubsi", "Qalampir do'lma", "Bifshteks",
  "Makaron po-flotski", "Spagetti bolonez", "Go'shtli grechka", "Karam dimlama", "Jarkop", "Kartoshkali zapekanka",
  "Toshkent salati", "Xonim", "Chebureki", "Pelmen", "Chuchvara", "Go'shtli gumma", "Ugra osh", "Mampar", "Shivit oshi",
]);

export function priceFor(name: string, tags: string[]): 1 | 2 | 3 {
  if (tags.some((t) => LEVEL3.includes(t))) return MEAT_BUT_MID.has(name) ? 2 : 3;
  if (tags.some((t) => LEVEL2.includes(t))) return 2;
  return 1;
}