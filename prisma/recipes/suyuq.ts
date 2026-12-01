import { DAFNA, KOKAT, MURCH, TUZ, ZIRA, type SeedRecipe } from "./common";

export const SUYUQ: Record<string, SeedRecipe> = {
  Mastava: {
    i: ["Mol yoki qo'y go'shti|400|g", "Guruch|150|g", "Kartoshka|3|dona", "Sabzi|2|dona", "Piyoz|2|dona", "Pomidor|2|dona", "Tomat pastasi|1|osh qoshiq", "O'simlik yog'i|4|osh qoshiq", "Suv|2000|ml", ZIRA, TUZ, MURCH, "Qatiq (yoki suzma)|4|osh qoshiq", KOKAT],
    q: [
      "Go'shtni kichik kubik qilib to'g'rang. Piyoz, sabzi va kartoshkani ham kubik qiling, guruchni yuvib qo'ying.",
      "7|Qozonda yog'ni qizdirib, go'shtni qizarguncha qovuring.",
      "7|Piyozni qo'shib oltin rangga kirguncha, so'ng sabzini qo'shib yumshaguncha qovuring.",
      "4|Pomidor va tomat pastasini qo'shib, 3–4 daqiqa qovuring.",
      "20|Qaynoq suv quying, tuz va zira solib, past olovda 20 daqiqa qaynating.",
      "20|Guruch va kartoshkani solib, guruch pishguncha 15–20 daqiqa qaynating.",
      "Kosaga solib, qatiq va maydalangan ko'kat bilan torting.",
    ],
  },
  "Qaynatma sho'rva": {
    i: ["Qo'y go'shti (qovurg'ali)|600|g", "Kartoshka|4|dona", "Sabzi|2|dona", "Piyoz|1|dona", "Pomidor|1|dona", "Bulg'or qalampiri|1|dona", "Suv|2500|ml", "Qora murch (donador)|5|dona", "Zira|0.5|choy qoshiq", TUZ, KOKAT],
    q: [
      "Go'shtni yirik bo'laklarga bo'lib yuving va sovuq suvga solib olovga qo'ying.",
      "10|Qaynay boshlaganda ko'pigini yaxshilab oling.",
      "60|Olovni pasaytirib, butun piyoz va tuz solib, 1 soat sekin qaynating.",
      "Sabzini uzunasiga 2–4 bo'lakka, kartoshkani yirik bo'laklarga to'g'rang.",
      "25|Sabzi, kartoshka, pomidor, qalampir va donador murchni solib, 25 daqiqa qaynating.",
      "10|Zira qo'shib, olovni o'chiring va 10 daqiqa dam bering.",
      "Go'sht va sabzavotlarni likopchaga, sho'rvani kosaga solib, ko'kat sepib torting.",
    ],
  },
  "Qovurma sho'rva": {
    i: ["Mol go'shti|500|g", "Kartoshka|4|dona", "Sabzi|2|dona", "Piyoz|2|dona", "Pomidor|2|dona", "Bulg'or qalampiri|1|dona", "O'simlik yog'i|5|osh qoshiq", "Suv|2000|ml", ZIRA, TUZ, MURCH, KOKAT],
    q: [
      "Go'shtni o'rtacha bo'laklarga, sabzavotlarni yirik qilib to'g'rang.",
      "10|Qozonda yog'ni qizdirib, go'shtni har tomondan qizarguncha qovuring.",
      "5|Piyozni qo'shib qovuring, so'ng sabzi va qalampirni qo'shing.",
      "5|Pomidorni qo'shib, 5 daqiqa qovuring.",
      "40|Qaynoq suv quyib, tuz solib, past olovda 40 daqiqa qaynating.",
      "20|Kartoshkani solib pishguncha qaynating, oxirida zira va murch qo'shing.",
      "Ko'kat sepib torting.",
    ],
  },
  "Moshxo'rda": {
    i: ["Mol go'shti|300|g", "Mosh|200|g", "Guruch|100|g", "Kartoshka|2|dona", "Sabzi|1|dona", "Piyoz|2|dona", "Pomidor|1|dona", "Tomat pastasi|1|osh qoshiq", "O'simlik yog'i|4|osh qoshiq", "Suv|2500|ml", ZIRA, TUZ, MURCH, "Qatiq|4|osh qoshiq", KOKAT],
    q: [
      "40|Moshni yuvib, qaynab turgan suvda yorila boshlaguncha 30–40 daqiqa qaynating.",
      "Go'sht, piyoz, sabzi va kartoshkani mayda kubik qilib to'g'rang.",
      "10|Boshqa qozonda go'shtni qovuring, piyoz va sabzini qo'shing.",
      "4|Pomidor va tomat pastasini qo'shib qovuring.",
      "Moshni suvi bilan qozonga o'tkazing, tuz va zira qo'shing.",
      "20|Guruch va kartoshkani solib, guruch pishib, sho'rva quyuqlashguncha qaynating.",
      "Qatiq va ko'kat bilan torting.",
    ],
  },
  "Kuza sho'rva": {
    i: ["Qo'y go'shti|600|g", "No'xat|120|g", "Kartoshka|4|dona", "Sabzi|2|dona", "Piyoz|2|dona", "Pomidor|2|dona", "Bulg'or qalampiri|1|dona", "Suv|1600|ml", ZIRA, TUZ, MURCH, KOKAT],
    q: [
      "No'xatni kechasi bilan (kamida 8 soat) suvda ivitib qo'ying.",
      "Go'shtni 4 ga bo'lib, har bir kuzaga (sopol idishga) teng soling.",
      "Har kuzaga no'xat, yirik to'g'ralgan piyoz, sabzi, kartoshka, pomidor va qalampir soling.",
      "Tuz, murch va zira sepib, kuzalarni yelkasigacha sovuq suv bilan to'ldiring.",
      "180|Kuzalarni 160–170°C pechga yoki tandirga qo'yib, 3 soat sekin pishiring.",
      "Ko'kat sepib, kuzaning o'zida torting.",
    ],
  },
  "No'xat sho'rva": {
    i: ["Mol yoki qo'y go'shti|500|g", "No'xat|200|g", "Kartoshka|3|dona", "Sabzi|2|dona", "Piyoz|1|dona", "Pomidor|1|dona", "Suv|2500|ml", ZIRA, TUZ, MURCH, KOKAT],
    q: [
      "No'xatni kechasi bilan suvda ivitib qo'ying.",
      "15|Go'shtni bo'laklab, no'xat bilan sovuq suvga soling; qaynagach ko'pigini oling.",
      "60|Past olovda 1 soat qaynating.",
      "Piyoz, sabzi va kartoshkani yirik to'g'rang.",
      "25|Sabzavotlar va pomidorni solib, tuz qo'shib, 25 daqiqa qaynating.",
      "Zira va murch qo'shib, ko'kat sepib torting.",
    ],
  },
  "Tovuq sho'rva": {
    i: ["Tovuq (son yoki qanot)|600|g", "Kartoshka|3|dona", "Sabzi|1|dona", "Piyoz|1|dona", "Suv|2000|ml", DAFNA, TUZ, MURCH, KOKAT],
    q: [
      "10|Tovuqni sovuq suvga solib qaynating va ko'pigini oling.",
      "25|Butun piyoz va dafna yaprog'ini solib, past olovda 25 daqiqa qaynating.",
      "Kartoshkani kubik, sabzini halqa qilib to'g'rang.",
      "20|Sabzavotlarni solib, tuz qo'shib, pishguncha qaynating.",
      "Piyoz va dafnani olib tashlang, ko'kat sepib torting.",
    ],
  },
  "Tovuqli lapsha": {
    i: ["Tovuq|500|g", "Lapsha (yoki vermishel)|150|g", "Sabzi|1|dona", "Piyoz|1|dona", "Sariyog'|20|g", "Suv|2000|ml", DAFNA, TUZ, MURCH, KOKAT],
    q: [
      "30|Tovuqni sovuq suvga solib qaynating, ko'pigini oling va past olovda 30 daqiqa pishiring.",
      "Tovuqni olib, suyagidan ajratib, tolalarga bo'ling.",
      "5|Sariyog'da mayda piyoz va qirg'ichdan o'tgan sabzini qovuring.",
      "5|Qovurmani bulonga soling, tuz va dafna qo'shing.",
      "7|Lapshani solib, 5–7 daqiqa qaynating.",
      "Go'shtni qaytarib soling va ko'kat sepib torting.",
    ],
  },
  "Frikadelli sho'rva": {
    i: ["Mol qiymasi|300|g", "Tuxum|1|dona", "Kartoshka|3|dona", "Sabzi|1|dona", "Piyoz|2|dona", "Guruch|2|osh qoshiq", "O'simlik yog'i|2|osh qoshiq", "Suv|2000|ml", DAFNA, TUZ, MURCH, KOKAT],
    q: [
      "Bitta piyozni mayda to'g'rab, qiyma, tuxum, tuz va murch bilan aralashtiring.",
      "Ho'l qo'l bilan yong'oqdek kichik frikadellilar yasang.",
      "10|Suvni qaynatib, kubik kartoshka va yuvilgan guruchni soling.",
      "5|Ikkinchi piyoz va sabzini yog'da qovurib, sho'rvaga qo'shing.",
      "12|Frikadellilarni birma-bir solib, yuzaga chiqqanidan keyin 10–12 daqiqa qaynating.",
      "Tuz va dafna qo'shib, ko'kat sepib torting.",
    ],
  },
  Borsh: {
    i: ["Mol go'shti (suyakli)|500|g", "Lavlagi|2|dona", "Karam|300|g", "Kartoshka|3|dona", "Sabzi|1|dona", "Piyoz|1|dona", "Pomidor|1|dona", "Tomat pastasi|1|osh qoshiq", "Sarimsoq|2|tish", "Sirka (6%)|1|osh qoshiq", "O'simlik yog'i|3|osh qoshiq", "Suv|2500|ml", DAFNA, TUZ, MURCH, "Smetana|4|osh qoshiq", KOKAT],
    q: [
      "60|Go'shtni sovuq suvga solib qaynating, ko'pigini olib, past olovda 1 soat pishiring.",
      "Lavlagi va sabzini qirg'ichdan o'tkazing, piyozni mayda, karamni ingichka to'g'rang.",
      "10|Yog'da piyoz va sabzini qovuring; lavlagi, qirg'ichdan o'tgan pomidor, tomat va sirkani qo'shib 10 daqiqa dimlang.",
      "10|Bulonga kubik kartoshkani soling, 10 daqiqadan so'ng karamni qo'shing.",
      "10|Lavlagili qovurmani solib, tuz, murch va dafna qo'shib 10 daqiqa qaynating.",
      "10|Ezilgan sarimsoqni qo'shib, olovni o'chiring va 10 daqiqa dam bering.",
      "Smetana va ko'kat bilan torting.",
    ],
  },
  "Shchi (karam sho'rva)": {
    i: ["Mol go'shti|500|g", "Karam|500|g", "Kartoshka|3|dona", "Sabzi|1|dona", "Piyoz|1|dona", "Pomidor|1|dona", "O'simlik yog'i|2|osh qoshiq", "Suv|2500|ml", DAFNA, TUZ, MURCH, "Smetana|4|osh qoshiq", KOKAT],
    q: [
      "60|Go'shtni sovuq suvda qaynatib, ko'pigini oling va 1 soat pishiring.",
      "Karamni ingichka, kartoshkani kubik, sabzi va piyozni mayda to'g'rang.",
      "10|Kartoshkani bulonga soling.",
      "7|Yog'da piyoz, sabzi va pomidorni qovuring.",
      "15|Karam va qovurmani solib, tuz va dafna qo'shib, karam yumshaguncha qaynating.",
      "Smetana va ko'kat bilan torting.",
    ],
  },
  "Yasmiq sho'rva": {
    i: ["Qizil yasmiq|200|g", "Kartoshka|2|dona", "Sabzi|1|dona", "Piyoz|1|dona", "Tomat pastasi|1|osh qoshiq", "O'simlik yog'i|3|osh qoshiq", "Suv|1500|ml", ZIRA, "Qizil qalampir (kukun)|0.5|choy qoshiq", TUZ, "Limon|1|dona"],
    q: [
      "Yasmiqni suv tiniqlashguncha yuving.",
      "5|Qozonda yog'da mayda to'g'ralgan piyoz va sabzini yumshaguncha qovuring.",
      "2|Tomat pastasi, zira va qizil qalampirni qo'shib, 1–2 daqiqa qovuring.",
      "25|Yasmiq, kubik kartoshka va suvni qo'shib, tuz solib, yasmiq ezilguncha qaynating.",
      "Xohlasangiz, blender bilan pyure holiga keltiring.",
      "Limon bo'lakchalari bilan torting.",
    ],
  },
  "Zamburug'li sho'rva": {
    i: ["Zamburug' (shampinon)|400|g", "Kartoshka|3|dona", "Sabzi|1|dona", "Piyoz|1|dona", "Sariyog'|30|g", "Suv|1800|ml", DAFNA, TUZ, MURCH, "Smetana|4|osh qoshiq", "Shivit|1|bog'"],
    q: [
      "Zamburug'ni yuvib, plastinka qilib to'g'rang; kartoshkani kubik qiling.",
      "10|Sariyog'da mayda piyoz va sabzini qovuring, so'ng zamburug'ni qo'shib suvi qochguncha qovuring.",
      "10|Qaynayotgan suvga kartoshkani soling.",
      "15|Zamburug'li qovurmani qo'shib, tuz va dafna solib, 15 daqiqa qaynating.",
      "Smetana va shivit bilan torting.",
    ],
  },
  "Baliq sho'rva": {
    i: ["Baliq (sudak yoki laqqa)|600|g", "Kartoshka|3|dona", "Sabzi|1|dona", "Piyoz|1|dona", "Suv|2000|ml", "Qora murch (donador)|5|dona", DAFNA, TUZ, KOKAT],
    q: [
      "Baliqni tozalab, yirik bo'laklarga bo'ling.",
      "10|Qaynoq suvga butun piyoz, kubik kartoshka va halqa sabzini soling.",
      "15|Baliqni solib, ko'pigini oling va past olovda 15 daqiqa qaynating.",
      "5|Tuz, dafna va murch qo'shib, yana 5 daqiqa qaynating.",
      "Piyozni olib tashlang, ko'kat sepib torting.",
    ],
  },
  "Qovoq krem-sho'rva": {
    i: ["Qovoq (tozalangan)|600|g", "Kartoshka|2|dona", "Piyoz|1|dona", "Sariyog'|30|g", "Sut (yoki qaymoq)|200|ml", "Suv|600|ml", TUZ, MURCH, "Muskat yong'og'i|1|chimdim"],
    q: [
      "Qovoq, kartoshka va piyozni kubik qilib to'g'rang.",
      "5|Sariyog'da piyozni yumshaguncha qovuring.",
      "20|Qovoq va kartoshkani qo'shib, suv quying va 20 daqiqa pishguncha qaynating.",
      "Blender bilan silliq pyure holiga keltiring.",
      "3|Iliq sutni quyib, tuz, murch va muskat qo'shib, qaynatmasdan isiting.",
      "Qovoq urug'i yoki suxari bilan torting.",
    ],
  },
  Okroshka: {
    i: ["Qatiq (yoki ayron)|1000|ml", "Sovuq suv|500|ml", "Kartoshka|3|dona", "Tuxum|4|dona", "Qaynatilgan kolbasa|250|g", "Bodring|3|dona", "Ko'kat (shivit, ko'k piyoz)|1|bog'", TUZ],
    q: [
      "20|Kartoshkani po'sti bilan, tuxumni alohida qaynatib, sovuting.",
      "Kartoshka, tuxum, kolbasa va bodringni mayda kubik qiling.",
      "Ko'katni mayda to'g'rang.",
      "Hammasini katta idishda tuz bilan aralashtiring.",
      "Qatiqni sovuq suv bilan suyultirib, ustidan quying.",
      "30|Muzlatgichda 30 daqiqa sovutib torting.",
    ],
  },
  Chalop: {
    i: ["Qatiq|750|ml", "Sovuq suv|500|ml", "Bodring|3|dona", "Ko'kat (shivit, kashnich, rayhon)|1|bog'", "Sarimsoq|1|tish", TUZ],
    q: [
      "Bodringni mayda kubik yoki somoncha qilib to'g'rang.",
      "Ko'katni mayda to'g'rang, sarimsoqni ezing.",
      "Qatiqni sovuq suv bilan aralashtirib, tuz qo'shing.",
      "Bodring, ko'kat va sarimsoqni qo'shib aralashtiring.",
      "Juda sovuq holda, xohlasangiz muz bo'lakchalari bilan torting.",
    ],
  },
  "Sutli makaron": {
    i: ["Sut|1000|ml", "Vermishel (mayda makaron)|150|g", "Shakar|2|osh qoshiq", "Sariyog'|20|g", "Tuz|1|chimdim"],
    q: [
      "Sutni qalin tubli qozonda qaynating, kuyib qolmasligi uchun aralashtirib turing.",
      "Shakar va bir chimdim tuz qo'shing.",
      "8|Makaronni solib, tez-tez aralashtirib, 7–8 daqiqa qaynating.",
      "5|Olovni o'chirib, sariyog' qo'shing va 5 daqiqa dam bering.",
    ],
  },
  "Loviya sho'rva": {
    i: ["Qizil loviya|200|g", "Mol go'shti|400|g", "Kartoshka|2|dona", "Sabzi|1|dona", "Piyoz|1|dona", "Pomidor|1|dona", "O'simlik yog'i|3|osh qoshiq", "Suv|2500|ml", ZIRA, TUZ, MURCH, KOKAT],
    q: [
      "Loviyani kechasi bilan suvda ivitib qo'ying.",
      "40|Loviyani yangi suvda go'sht bilan birga qaynating, ko'pigini olib, 40 daqiqa pishiring.",
      "10|Yog'da piyoz, sabzi va pomidorni qovuring.",
      "20|Kubik kartoshka va qovurmani solib, tuz qo'shib 20 daqiqa qaynating.",
      "Zira va murch qo'shib, ko'kat sepib torting.",
    ],
  },
};
