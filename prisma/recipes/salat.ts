import { KOKAT, MURCH, TUZ, type SeedRecipe } from "./common";

export const SALAT: Record<string, SeedRecipe> = {
  "Achchiq-chuchuk": {
    i: ["Pomidor|4|dona", "Piyoz (shirin)|1|dona", "Achchiq qalampir|1|dona", "Rayhon|0.5|bog'", TUZ, MURCH],
    q: [
      "5|Piyozni juda yupqa yarim halqa qilib, tuz bilan ezing; 5 daqiqadan so'ng sovuq suvda chayib siqing.",
      "Pomidorni yupqa yarim halqa qilib to'g'rang.",
      "Achchiq qalampirni juda mayda to'g'rang.",
      "Hammasini tuz, murch va rayhon bilan aralashtirib, darhol osh bilan torting.",
    ],
  },
  "Pomidor-bodring salati": {
    i: ["Pomidor|3|dona", "Bodring|3|dona", "Piyoz|1|dona", KOKAT, "O'simlik yog'i yoki smetana|2|osh qoshiq", TUZ, MURCH],
    q: [
      "Pomidor va bodringni bo'laklarga, piyozni yupqa halqa qiling.",
      "Ko'katni maydalang.",
      "Tuz, murch va yog' (yoki smetana) bilan aralashtiring.",
      "Darhol torting — oldindan tuzlansa suv chiqaradi.",
    ],
  },
  Olivye: {
    i: ["Kartoshka|3|dona", "Sabzi|1|dona", "Tuxum|4|dona", "Qaynatilgan kolbasa|300|g", "Tuzlangan bodring|3|dona", "Konserva ko'k no'xat|200|g", "Mayonez|200|g", TUZ, MURCH],
    q: [
      "25|Kartoshka va sabzini po'sti bilan, tuxumni alohida qaynatib, sovuting.",
      "Hammasini tozalab, no'xatdek mayda kubik qiling.",
      "Kolbasa va bodringni ham kubik qiling, no'xatning suvini to'king.",
      "Mayonez, tuz va murch bilan aralashtiring.",
      "30|Muzlatgichda 30 daqiqa sovutib torting.",
    ],
  },
  Vinegret: {
    i: ["Lavlagi|2|dona", "Kartoshka|3|dona", "Sabzi|1|dona", "Tuzlangan bodring|3|dona", "Tuzlangan karam|150|g", "Piyoz|1|dona", "O'simlik yog'i|3|osh qoshiq", TUZ],
    q: [
      "50|Lavlagini 50–60 daqiqa, kartoshka va sabzini 20–25 daqiqa po'sti bilan qaynatib, sovuting.",
      "Hammasini tozalab, bir xil mayda kubik qiling.",
      "Lavlagini avval yog' bilan aralashtiring — boshqa sabzavotlarni bo'yamaydi.",
      "Qolgan sabzavotlar, bodring, karam va piyozni qo'shing.",
      "Tuz va yog' bilan aralashtirib torting.",
    ],
  },
  "Toshkent salati": {
    i: ["Mol go'shti|300|g", "Ko'k turp (Marg'ilon turpi)|500|g", "Tuxum|3|dona", "Piyoz|2|dona", "O'simlik yog'i (piyozga)|100|ml", TUZ, MURCH],
    q: [
      "60|Go'shtni tuzli suvda pishguncha qaynatib sovuting.",
      "10|Turpni somoncha qilib to'g'rang, tuz sepib, 10 daqiqadan so'ng suvini siqing.",
      "Piyozni yarim halqa qilib, yog'da qizil-oltin rangga kirguncha qovuring, yog'ini to'kib sovuting.",
      "10|Tuxumni qaynatib, go'sht va tuxumni somoncha qiling.",
      "Turp, go'sht, piyoz va tuxumning bir qismini aralashtirib, tuz va murch qo'shing.",
      "Qolgan tuxum bilan bezab torting.",
    ],
  },
  "Karam salati": {
    i: ["Karam|500|g", "Sabzi|1|dona", "Sirka (6%)|1|osh qoshiq", "Shakar|1|choy qoshiq", "O'simlik yog'i|3|osh qoshiq", TUZ, KOKAT],
    q: [
      "Karamni ingichka to'g'rang va tuz bilan qo'lda ezib, shira chiqaring.",
      "Sabzini qirg'ichdan o'tkazing.",
      "Sirka, shakar va yog'ni qo'shib aralashtiring.",
      "10|10 daqiqa turgach, ko'kat sepib torting.",
    ],
  },
  "Koreyscha sabzi": {
    i: ["Sabzi|500|g", "Sarimsoq|3|tish", "O'simlik yog'i|80|ml", "Sirka (6%)|2|osh qoshiq", "Shakar|1|osh qoshiq", "Kashnich urug'i (maydalangan)|1|choy qoshiq", "Qizil qalampir (kukun)|0.5|choy qoshiq", "Tuz|1|choy qoshiq"],
    q: [
      "Sabzini maxsus qirg'ichda uzun somoncha qilib qirg'ichlang.",
      "Tuz, shakar va sirkani qo'shib, qo'lda ezing.",
      "Ustiga ezilgan sarimsoq, kashnich urug'i va qizil qalampir seping.",
      "Yog'ni tutun chiqquncha qizdirib, ziravorlar ustidan quying va aralashtiring.",
      "120|Muzlatgichda kamida 2 soat damlang.",
    ],
  },
  "Lavlagi salati": {
    i: ["Lavlagi|3|dona", "Sarimsoq|2|tish", "Yong'oq|50|g", "Mayonez yoki smetana|3|osh qoshiq", TUZ],
    q: [
      "50|Lavlagini po'sti bilan yumshaguncha 50–60 daqiqa qaynating yoki pechda pishiring.",
      "Sovigach tozalab, qirg'ichdan o'tkazing.",
      "Ezilgan sarimsoq, maydalangan yong'oq va tuz qo'shing.",
      "Mayonez yoki smetana bilan aralashtirib torting.",
    ],
  },
  "Sezar salati": {
    i: ["Tovuq filesi|400|g", "Salat bargi (romen yoki aysberg)|200|g", "Cherri pomidor|10|dona", "Pishloq (parmezan)|50|g", "Oq non|150|g", "Sarimsoq|2|tish", "Zaytun yog'i|3|osh qoshiq", "Mayonez|3|osh qoshiq", "Limon sharbati|1|osh qoshiq", "Xantal|1|choy qoshiq", TUZ, MURCH],
    q: [
      "8|Nonni kubik qilib, sarimsoqli yog' bilan aralashtiring va 180°C pechda 8 daqiqa quriting.",
      "12|Tovuqni tuz va murch bilan ishqalab, tovada har tomonini 5–6 daqiqadan qovuring va bo'laklang.",
      "Mayonez, limon sharbati, xantal va ezilgan sarimsoqdan sous tayyorlang.",
      "Salat barglarini qo'lda yirtib, sous bilan aralashtiring.",
      "Tovuq, cherri va suxarini qo'shib, ustidan pishloq qirib torting.",
    ],
  },
  "Grek salati": {
    i: ["Pomidor|3|dona", "Bodring|2|dona", "Bulg'or qalampiri|1|dona", "Qizil piyoz|1|dona", "Pishloq (feta yoki brinza)|150|g", "Zaytun|80|g", "Zaytun yog'i|3|osh qoshiq", "Limon sharbati|1|osh qoshiq", "Oregano|0.5|choy qoshiq", TUZ],
    q: [
      "Pomidor, bodring va qalampirni yirik bo'laklarga to'g'rang.",
      "Piyozni yupqa halqa qiling.",
      "Sabzavotlar va zaytunni aralashtiring.",
      "Ustiga pishloqni kubik qilib qo'ying.",
      "Yog', limon sharbati, oregano va tuz bilan quyib torting.",
    ],
  },
  "Mimoza salati": {
    i: ["Konserva baliq (saira yoki gorbusha)|250|g", "Kartoshka|3|dona", "Sabzi|2|dona", "Tuxum|4|dona", "Pishloq|100|g", "Piyoz|1|dona", "Mayonez|200|g", TUZ],
    q: [
      "25|Kartoshka, sabzi va tuxumni qaynatib, sovuting.",
      "Baliqni suyagidan tozalab, sanchqida ezing.",
      "Sabzavot va pishloqni alohida qirg'ichdan o'tkazing; tuxum oqi va sarig'ini ajrating.",
      "Qatlam-qatlam tering: baliq, piyoz, kartoshka, sabzi, tuxum oqi, pishloq — har qavatga mayonez surting.",
      "Eng ustiga tuxum sarig'ini seping.",
      "120|Muzlatgichda kamida 2 soat damlang.",
    ],
  },
  "Tovuq va zamburug' salati": {
    i: ["Tovuq filesi|400|g", "Zamburug'|300|g", "Tuxum|3|dona", "Piyoz|1|dona", "Pishloq|80|g", "Mayonez|150|g", "O'simlik yog'i|2|osh qoshiq", TUZ, MURCH],
    q: [
      "20|Tovuqni tuzli suvda qaynatib, sovutib, tolalarga ajrating.",
      "10|Zamburug' va piyozni yog'da qovurib, sovuting.",
      "10|Tuxumni qaynatib, kubik qiling.",
      "Hammasini mayonez, tuz va murch bilan aralashtiring.",
      "Pishloq qirib bezab torting.",
    ],
  },
  "Qizil loviya salati": {
    i: ["Konserva qizil loviya|400|g", "Tuxum|3|dona", "Pishloq|100|g", "Sarimsoq|2|tish", "Suxari|50|g", "Mayonez|3|osh qoshiq", KOKAT, TUZ],
    q: [
      "10|Tuxumni qaynatib, kubik qiling.",
      "Loviyaning suvini to'kib, chaying.",
      "Pishloqni qirg'ichdan o'tkazing, sarimsoqni ezing.",
      "Hammasini mayonez va ko'kat bilan aralashtiring.",
      "Suxarini tortish oldidan qo'shing, yumshab qolmasin.",
    ],
  },
  "Baqlajon salati": {
    i: ["Baqlajon|3|dona", "Pomidor|2|dona", "Bulg'or qalampiri|2|dona", "Piyoz|1|dona", "Sarimsoq|3|tish", "O'simlik yog'i|4|osh qoshiq", "Sirka (6%)|1|osh qoshiq", KOKAT, TUZ, MURCH],
    q: [
      "30|Baqlajon va qalampirni butunligicha 200°C pechda yoki olovda yumshaguncha pishiring.",
      "10|Qopqoqli idishda 10 daqiqa bug'latib, po'stini arching.",
      "Baqlajon va qalampirni mayda to'g'rang, pomidor va piyozni kubik qiling.",
      "Sarimsoq, ko'kat, yog', sirka, tuz va murch bilan aralashtiring.",
      "Sovutib torting.",
    ],
  },
  "Bahor salati": {
    i: ["Yosh karam|300|g", "Bodring|2|dona", "Ko'k piyoz|1|bog'", "Shivit|1|bog'", "O'simlik yog'i yoki smetana|3|osh qoshiq", "Limon sharbati|1|osh qoshiq", TUZ],
    q: [
      "Karamni ingichka to'g'rab, tuz bilan ezing.",
      "Bodringni somoncha qiling.",
      "Ko'k piyoz va shivitni maydalang.",
      "Hammasini yog' yoki smetana va limon sharbati bilan aralashtiring.",
    ],
  },
  "Turp salati": {
    i: ["Turp (ko'k yoki qora)|500|g", "Sabzi|1|dona", "Piyoz|1|dona", "O'simlik yog'i|3|osh qoshiq", TUZ, KOKAT],
    q: [
      "Turp va sabzini somoncha qirg'ichdan o'tkazing.",
      "10|Turpni tuzlab, 10 daqiqadan so'ng suvini siqing — achchig'i ketadi.",
      "Piyozni yupqa halqa qilib, yog'da ozgina qovuring.",
      "Hammasini yog', tuz va ko'kat bilan aralashtirib torting.",
    ],
  },
};
