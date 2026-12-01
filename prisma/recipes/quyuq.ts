import { DAFNA, KOKAT, MURCH, TUZ, ZIRA, type SeedRecipe } from "./common";

export const QUYUQ: Record<string, SeedRecipe> = {
  "Osh (palov)": {
    i: ["Qo'y go'shti|600|g", "Guruch (devzira yoki lazer)|600|g", "Sabzi (sariq va qizil)|600|g", "Piyoz|2|dona", "O'simlik yog'i|150|ml", "Sarimsoq|2|bosh", "Zira|1|osh qoshiq", "Zirk (barberis)|1|choy qoshiq", "Suv|900|ml", TUZ],
    q: [
      "30|Guruchni bir necha marta yuvib, iliq tuzli suvda 30 daqiqa ivitib qo'ying.",
      "Sabzini ingichka somoncha, piyozni yarim halqa, go'shtni yirik bo'laklarga to'g'rang.",
      "5|Qozonda yog'ni tutun chiqquncha qizdiring.",
      "10|Go'shtni solib qizarguncha qovuring, so'ng piyozni qo'shib oltin rangga kiriting.",
      "10|Sabzini qo'shib, avval aralashtirmasdan, keyin aralashtirib yumshaguncha qovuring.",
      "40|Zira, zirk va tuz qo'shib, qaynoq suv quying (zirvak) va past olovda 40 daqiqa qaynating.",
      "Guruchni suvini to'kib, zirvak ustiga tekis yoying; guruchdan 1,5–2 sm yuqori suv quying, sarimsoqni botiring.",
      "25|Suv singgach, guruchni tepalik qilib yig'ing, cho'p bilan teshiklar oching, qopqoqni yopib past olovda 25 daqiqa dimlang.",
      "Aralashtirib laganga soling, go'shtni to'g'rab ustiga qo'yib torting.",
    ],
  },
  "Tovuqli palov": {
    i: ["Tovuq (son)|800|g", "Guruch|500|g", "Sabzi|500|g", "Piyoz|2|dona", "O'simlik yog'i|120|ml", "Sarimsoq|1|bosh", ZIRA, "Suv|800|ml", TUZ],
    q: [
      "30|Guruchni yuvib, iliq suvda 30 daqiqa ivitib qo'ying.",
      "Tovuqni bo'laklarga, sabzini somoncha, piyozni yarim halqa to'g'rang.",
      "10|Qizigan yog'da tovuqni qizarguncha qovuring, piyozni qo'shing.",
      "8|Sabzini qo'shib yumshaguncha qovuring, zira va tuz soling.",
      "15|Suv quyib, 15 daqiqa qaynating (zirvak).",
      "Guruchni tekis yoyib, ustidan 1,5 sm suv quying va sarimsoqni botiring.",
      "25|Suv singgach, guruchni yig'ib, qopqoqni yopib past olovda 25 daqiqa dimlang.",
    ],
  },
  Moshkichiri: {
    i: ["Mosh|200|g", "Guruch|300|g", "Mol go'shti|400|g", "Piyoz|2|dona", "Sabzi|1|dona", "O'simlik yog'i|100|ml", "Suv|1500|ml", ZIRA, TUZ, "Qatiq|4|osh qoshiq"],
    q: [
      "30|Moshni yuvib, yorila boshlaguncha 30 daqiqa qaynating.",
      "10|Qozonda go'shtni qovuring, piyoz va sabzini qo'shing.",
      "Moshni suvi bilan qozonga soling, tuz va zira qo'shing.",
      "Yuvilgan guruchni solib aralashtiring — suv guruchdan 1,5 sm yuqori bo'lsin.",
      "25|Qopqog'ini yopib, past olovda guruch pishib, bo'tqa quyuqlashguncha dimlang.",
      "Qatiq bilan torting.",
    ],
  },
  Shavla: {
    i: ["Mol go'shti|400|g", "Guruch|400|g", "Sabzi|2|dona", "Piyoz|2|dona", "O'simlik yog'i|100|ml", "Suv|1500|ml", ZIRA, TUZ, MURCH],
    q: [
      "Go'sht, piyoz va sabzini mayda to'g'rang, guruchni yuving.",
      "10|Go'shtni yog'da qovuring, piyozni qo'shing.",
      "7|Sabzini qo'shib qovuring, tuz va ziravorlarni soling.",
      "10|Suv quyib qaynating, so'ng guruchni soling.",
      "25|Tez-tez aralashtirib, guruch ezilib bo'tqasimon bo'lguncha past olovda pishiring.",
      "10|Qopqog'ini yopib, 10 daqiqa dam bering.",
    ],
  },
  Dimlama: {
    i: ["Qo'y yoki mol go'shti|600|g", "Kartoshka|5|dona", "Karam|500|g", "Sabzi|2|dona", "Piyoz|3|dona", "Pomidor|3|dona", "Bulg'or qalampiri|2|dona", "O'simlik yog'i|4|osh qoshiq", "Sarimsoq|1|bosh", ZIRA, TUZ, MURCH, KOKAT],
    q: [
      "Sabzavotlarni yirik bo'laklarga, go'shtni o'rtacha bo'laklarga to'g'rang.",
      "Qozon tubiga yog' quyib, go'shtni bir qavat tering, tuz va zira seping.",
      "Ustiga qatlam-qatlam piyoz, sabzi, pomidor, qalampir, kartoshka va karam tering; har qavatga tuz seping.",
      "Sarimsoqni butunligicha o'rtaga qo'ying, eng ustini karam barglari bilan yoping.",
      "10|Qopqog'ini zich yopib, o'rta olovda qaynay boshlaguncha qizdiring.",
      "90|Olovni pasaytirib, suv qo'shmasdan 1,5 soat dimlang.",
      "Ko'kat sepib, qatlamlarini buzmay torting.",
    ],
  },
  "Qozon kabob": {
    i: ["Qo'y go'shti (qovurg'a)|800|g", "Kartoshka|8|dona", "Piyoz|2|dona", "O'simlik yog'i|100|ml", "Suv|100|ml", ZIRA, TUZ, MURCH, KOKAT],
    q: [
      "Go'shtni qovurg'asi bilan bo'laklarga, kartoshkani yarmiga bo'ling.",
      "15|Qozonda yog'ni qizdirib, go'shtni qizarguncha qovuring, tuz va zira seping.",
      "15|Kartoshkani alohida yog'da oltin rangga kirguncha qovuring.",
      "5|Halqa qilib to'g'ralgan piyozni go'shtga qo'shing.",
      "Kartoshkani go'sht ustiga terib, 100 ml suv quying.",
      "30|Qopqog'ini yopib, past olovda 30 daqiqa dimlang.",
      "Ko'kat sepib torting.",
    ],
  },
  Jarkop: {
    i: ["Mol go'shti|500|g", "Kartoshka|6|dona", "Piyoz|2|dona", "Pomidor|2|dona", "Bulg'or qalampiri|1|dona", "O'simlik yog'i|80|ml", "Sarimsoq|3|tish", ZIRA, TUZ, MURCH, KOKAT],
    q: [
      "Go'shtni mayda bo'laklarga, kartoshkani kubik qilib to'g'rang.",
      "10|Go'shtni yog'da qizarguncha qovuring.",
      "5|Piyoz, qalampir va pomidorni qo'shib qovuring.",
      "15|Kartoshkani alohida yarim tayyor bo'lguncha qovuring.",
      "15|Kartoshkani go'shtga qo'shib, tuz, zira, sarimsoq solib, qopqoq ostida 15 daqiqa dimlang.",
      "Ko'kat bilan torting.",
    ],
  },
  Qovurdoq: {
    i: ["Qo'y go'shti|600|g", "Kartoshka|5|dona", "Piyoz|2|dona", "O'simlik yog'i (yoki dumba)|80|ml", ZIRA, TUZ, MURCH, KOKAT],
    q: [
      "Go'shtni mayda bo'laklarga to'g'rang.",
      "20|Qizigan yog'da go'shtni o'z suvi qochib, qizarguncha qovuring.",
      "5|Yarim halqa piyozni qo'shing.",
      "20|Kubik kartoshkani solib, tuz va zira sepib, vaqti-vaqti bilan aralashtirib qovuring.",
      "10|Qopqog'ini yopib, 10 daqiqa dimlab torting.",
    ],
  },
  "Kabob (shashlik)": {
    i: ["Qo'y go'shti (son qismi)|1000|g", "Dumba yog'i|150|g", "Piyoz|3|dona", ZIRA, "Qora murch|1|choy qoshiq", TUZ, KOKAT],
    q: [
      "Go'shtni 3–4 sm bo'laklarga, dumbani mayda bo'laklarga to'g'rang.",
      "120|Go'shtni halqa piyoz, tuz, zira va murch bilan aralashtirib, kamida 2 soat marinadlang.",
      "Sixlarga go'sht va dumbani navbatma-navbat tering.",
      "Ko'mir cho'g'ga aylanib, alangasi so'nguncha kuting.",
      "15|Sixlarni tez-tez aylantirib, 12–15 daqiqa pishiring.",
      "Halqa piyoz va ko'kat bilan torting.",
    ],
  },
  "Tovuq kabob": {
    i: ["Tovuq soni (filesi)|1000|g", "Piyoz|2|dona", "Qatiq|4|osh qoshiq", "Sarimsoq|3|tish", ZIRA, "Qizil qalampir (kukun)|1|choy qoshiq", "O'simlik yog'i|2|osh qoshiq", TUZ],
    q: [
      "Tovuqni 4 sm bo'laklarga to'g'rang.",
      "60|Qatiq, ezilgan sarimsoq, piyoz, ziravorlar va tuz bilan aralashtirib, 1 soat marinadlang.",
      "Sixlarga terib, yog' surting.",
      "15|Cho'g'da yoki 220°C pechda aylantirib, 12–15 daqiqa pishiring.",
      "Piyoz va ko'kat bilan torting.",
    ],
  },
  "Lyulya kabob": {
    i: ["Qo'y go'shti|800|g", "Dumba yog'i|100|g", "Piyoz|2|dona", ZIRA, "Qizil qalampir (kukun)|0.5|choy qoshiq", TUZ, MURCH],
    q: [
      "Go'sht va dumbani go'sht maydalagichdan o'tkazing; piyozni maydalab, suvini siqing.",
      "10|Qiymani piyoz, tuz va ziravorlar bilan aralashtirib, idishga 10–15 marta urib, yopishqoq qiling.",
      "30|Muzlatgichda 30 daqiqa sovuting.",
      "Ho'l qo'l bilan qiymani yassi sixlarga uzunchoq qilib yopishtiring.",
      "10|Cho'g'da aylantirib, 8–10 daqiqa pishiring.",
      "Lavash, piyoz va ko'kat bilan torting.",
    ],
  },
  "Kotlet va pyure": {
    i: ["Mol qiymasi|500|g", "Oq non|50|g", "Sut|250|ml", "Tuxum|1|dona", "Piyoz|1|dona", "Sarimsoq|2|tish", "Un|3|osh qoshiq", "O'simlik yog'i|4|osh qoshiq", "Kartoshka|1000|g", "Sariyog'|40|g", TUZ, MURCH],
    q: [
      "Nonni 100 ml sutda ivitib, siqing; piyoz va sarimsoqni maydalang.",
      "Qiyma, non, piyoz, sarimsoq, tuxum, tuz va murchni yaxshilab aralashtiring.",
      "Ho'l qo'l bilan kotletlar yasab, unga belang.",
      "12|Qizigan yog'da har tomonini 4–5 daqiqadan qovuring, so'ng qopqoq ostida 3 daqiqa dimlang.",
      "20|Kartoshkani tozalab, tuzli suvda yumshaguncha qaynating.",
      "Suvini to'kib, qolgan iliq sut va sariyog' bilan ezib pyure qiling.",
      "Kotletlarni pyure bilan torting.",
    ],
  },
  Tefteli: {
    i: ["Mol qiymasi|500|g", "Guruch|80|g", "Piyoz|2|dona", "Tuxum|1|dona", "Sabzi|1|dona", "Pomidor|2|dona", "Tomat pastasi|1|osh qoshiq", "Smetana|3|osh qoshiq", "Un|2|osh qoshiq", "O'simlik yog'i|3|osh qoshiq", "Suv|400|ml", DAFNA, TUZ, MURCH],
    q: [
      "10|Guruchni yarim pishguncha qaynatib, sovuting.",
      "Qiyma, guruch, bitta mayda piyoz, tuxum, tuz va murchni aralashtiring.",
      "Yong'oqdan kattaroq dumaloqlar yasab, unga belang.",
      "5|Yog'da teftelilarning ikki tomonini qizartirib, chuqur idishga tering.",
      "5|Qolgan piyoz va qirg'ichdan o'tgan sabzini qovuring; qirg'ichdan o'tgan pomidor, tomat, smetana va suv qo'shing.",
      "25|Sousni tefteli ustidan quyib, dafna solib, past olovda 25 daqiqa dimlang.",
    ],
  },
  Golubsi: {
    i: ["Karam|1|bosh", "Mol qiymasi|500|g", "Guruch|100|g", "Piyoz|2|dona", "Sabzi|1|dona", "Pomidor|2|dona", "Tomat pastasi|1|osh qoshiq", "Smetana|4|osh qoshiq", "O'simlik yog'i|3|osh qoshiq", "Suv|500|ml", TUZ, MURCH],
    q: [
      "5|Karam o'zagini kesib, qaynoq suvga soling va yumshagan barglarni birma-bir ajratib oling.",
      "10|Guruchni yarim pishguncha qaynating.",
      "Qiyma, guruch, bitta mayda piyoz, tuz va murchni aralashtiring.",
      "Har bargning qalin tomirini kesib, ichiga 1 osh qoshiq qiyma qo'yib, konvert qilib o'rang.",
      "5|Qolgan piyoz va sabzini qovurib, qirg'ichdan o'tgan pomidor, tomat, smetana va suv bilan sous tayyorlang.",
      "Golubsilarni qozonga zich tering, sousni ustidan quying.",
      "45|Qopqog'ini yopib, past olovda 45 daqiqa dimlang.",
    ],
  },
  "Qalampir do'lma": {
    i: ["Bulg'or qalampiri|8|dona", "Mol qiymasi|500|g", "Guruch|100|g", "Piyoz|2|dona", "Sabzi|1|dona", "Pomidor|3|dona", "Tomat pastasi|1|osh qoshiq", "O'simlik yog'i|3|osh qoshiq", "Suv|500|ml", TUZ, MURCH, KOKAT],
    q: [
      "Qalampirlarning bandini kesib, urug'idan tozalang.",
      "10|Guruchni yarim pishguncha qaynating.",
      "Qiyma, guruch, bitta mayda piyoz, tuz, murch va ko'katni aralashtiring.",
      "Qalampirlarni qiyma bilan to'ldiring.",
      "5|Qolgan piyoz, sabzi va pomidorni qovurib, tomat va suv qo'shing.",
      "45|Qalampirlarni tik holda qozonga terib, sousni quying va past olovda 45 daqiqa dimlang.",
    ],
  },
  Gulyash: {
    i: ["Mol go'shti|600|g", "Piyoz|2|dona", "Bulg'or qalampiri|2|dona", "Pomidor|2|dona", "Tomat pastasi|1|osh qoshiq", "Un|1|osh qoshiq", "Paprika (shirin qalampir kukuni)|1|choy qoshiq", "Sarimsoq|2|tish", "O'simlik yog'i|4|osh qoshiq", "Suv|500|ml", DAFNA, TUZ, MURCH],
    q: [
      "Go'shtni 2–3 sm kubik, piyozni yarim halqa, qalampirni somoncha to'g'rang.",
      "10|Go'shtni qizigan yog'da har tomondan qovuring.",
      "5|Piyoz va qalampirni qo'shib qovuring.",
      "3|Unni sepib aralashtiring, so'ng pomidor, tomat va paprikani qo'shing.",
      "60|Suv quyib, tuz va dafna solib, past olovda go'sht yumshaguncha 1 soat dimlang.",
      "Sarimsoq qo'shib, grechka, pyure yoki makaron bilan torting.",
    ],
  },
  Bifshteks: {
    i: ["Mol qiymasi|500|g", "Piyoz|1|dona", "Tuxum|5|dona", "O'simlik yog'i|4|osh qoshiq", TUZ, MURCH],
    q: [
      "Qiymani mayda piyoz, 1 dona tuxum, tuz va murch bilan aralashtiring.",
      "Kaftdek yassi 4 ta bifshteks yasang.",
      "10|Qizigan yog'da har tomonini 4–5 daqiqadan qovuring.",
      "4|Har bifshteks ustiga bittadan tuxum chaqing va qopqoq ostida oqi pishguncha qovuring.",
      "Kartoshka yoki salat bilan torting.",
    ],
  },
  "Tovuq qovurma": {
    i: ["Tovuq|800|g", "Kartoshka|6|dona", "Piyoz|2|dona", "O'simlik yog'i|80|ml", "Sarimsoq|3|tish", ZIRA, TUZ, MURCH, KOKAT],
    q: [
      "Tovuqni bo'laklarga, kartoshkani kubik, piyozni halqa qiling.",
      "15|Tovuqni yog'da qizarguncha qovuring.",
      "3|Piyozni qo'shib qovuring.",
      "15|Kartoshkani solib, tuz va zira sepib, vaqti-vaqti bilan aralashtirib qovuring.",
      "10|Sarimsoq qo'shib, qopqoq ostida 10 daqiqa dimlang; ko'kat bilan torting.",
    ],
  },
  "Pechda tovuq va kartoshka": {
    i: ["Tovuq (son)|1000|g", "Kartoshka|1000|g", "Piyoz|2|dona", "Sarimsoq|4|tish", "Mayonez (yoki smetana)|3|osh qoshiq", "O'simlik yog'i|3|osh qoshiq", "Paprika|1|choy qoshiq", TUZ, MURCH],
    q: [
      "Tovuqni tuz, murch, paprika, ezilgan sarimsoq va mayonez bilan aralashtiring.",
      "30|30 daqiqa marinadlang.",
      "Kartoshkani yirik bo'laklarga, piyozni halqa qilib, yog' va tuz bilan aralashtiring.",
      "Patnisga kartoshka va piyozni yoyib, ustiga tovuqni tering.",
      "50|200°C pechda 45–50 daqiqa, oltin rangga kirguncha pishiring.",
    ],
  },
  "Tovuq qanotlari": {
    i: ["Tovuq qanotlari|1000|g", "Soya sousi|3|osh qoshiq", "Asal|2|osh qoshiq", "Sarimsoq|3|tish", "Paprika|1|choy qoshiq", "O'simlik yog'i|2|osh qoshiq", TUZ, MURCH],
    q: [
      "Qanotlarni yuvib, quriting va bo'g'imidan ikkiga bo'ling.",
      "30|Soya sousi, asal, sarimsoq, paprika, yog' va murch bilan 30 daqiqa marinadlang.",
      "Patnisga pergament to'shab, qanotlarni bir qavat qilib tering.",
      "35|200°C pechda 35 daqiqa, yarmida ag'darib pishiring.",
    ],
  },
  "Zamburug'li tovuq": {
    i: ["Tovuq filesi|500|g", "Zamburug'|300|g", "Piyoz|1|dona", "Qaymoq (yoki sut)|200|ml", "Sariyog'|30|g", "Un|1|osh qoshiq", "Sarimsoq|2|tish", TUZ, MURCH, KOKAT],
    q: [
      "Tovuqni bo'laklarga, zamburug'ni plastinka, piyozni mayda to'g'rang.",
      "8|Sariyog'da tovuqni oq bo'lguncha qovurib, olib qo'ying.",
      "8|Shu yog'da piyoz va zamburug'ni suvi qochguncha qovuring.",
      "Unni sepib aralashtiring, qaymoq yoki sutni quying.",
      "10|Tovuqni qaytarib, tuz, murch, sarimsoq qo'shib, sous quyuqlashguncha pishiring.",
      "Ko'kat sepib, guruch yoki makaron bilan torting.",
    ],
  },
  "Tovuqli grechka": {
    i: ["Grechka|300|g", "Tovuq|500|g", "Piyoz|1|dona", "Sabzi|1|dona", "O'simlik yog'i|3|osh qoshiq", "Suv|600|ml", DAFNA, TUZ, MURCH],
    q: [
      "Grechkani saralab yuving.",
      "10|Tovuq bo'laklarini yog'da qovuring.",
      "5|Piyoz va sabzini qo'shib qovuring.",
      "Grechkani solib, qaynoq suv quying (grechkadan 2 barobar), tuz va dafna qo'shing.",
      "20|Qopqog'ini yopib, past olovda suv singguncha 20 daqiqa pishiring.",
    ],
  },
  "Go'shtli grechka": {
    i: ["Grechka|300|g", "Mol go'shti|400|g", "Piyoz|1|dona", "Sabzi|1|dona", "O'simlik yog'i|3|osh qoshiq", "Suv|700|ml", TUZ, MURCH],
    q: [
      "Go'shtni mayda bo'laklarga, piyoz va sabzini to'g'rang; grechkani yuving.",
      "15|Go'shtni yog'da qovurib, 100 ml suv qo'shib yumshaguncha dimlang.",
      "5|Piyoz va sabzini qo'shib qovuring.",
      "Grechka va qolgan qaynoq suvni soling, tuz qo'shing.",
      "20|Past olovda, qopqoq ostida 20 daqiqa pishiring.",
    ],
  },
  "Makaron po-flotski": {
    i: ["Makaron|400|g", "Mol qiymasi|400|g", "Piyoz|2|dona", "O'simlik yog'i|3|osh qoshiq", "Sariyog'|20|g", TUZ, MURCH],
    q: [
      "10|Makaronni tuzli suvda pishirib, suvini to'king.",
      "5|Yog'da mayda piyozni qovuring.",
      "10|Qiymani qo'shib, uvoqlab pishguncha qovuring; tuz va murch seping.",
      "3|Makaron va sariyog'ni qo'shib, aralashtirib 2–3 daqiqa qovuring.",
    ],
  },
  "Kolbasali makaron": {
    i: ["Makaron|400|g", "Kolbasa yoki sosiska|300|g", "Piyoz|1|dona", "O'simlik yog'i|2|osh qoshiq", "Sariyog'|20|g", "Pishloq|50|g", TUZ],
    q: [
      "10|Makaronni tuzli suvda qaynatib, suvini to'king.",
      "5|Kolbasani kubik, piyozni mayda to'g'rab, yog'da qovuring.",
      "Makaron va sariyog'ni qo'shib aralashtiring.",
      "Ustiga qirg'ichdan o'tgan pishloq sepib torting.",
    ],
  },
  "Spagetti bolonez": {
    i: ["Spagetti|400|g", "Mol qiymasi|400|g", "Piyoz|1|dona", "Sabzi|1|dona", "Sarimsoq|2|tish", "Pomidor|4|dona", "Tomat pastasi|1|osh qoshiq", "O'simlik yog'i|3|osh qoshiq", "Pishloq|50|g", TUZ, MURCH, "Rayhon|1|bog'"],
    q: [
      "Piyoz, sabzi va sarimsoqni mayda to'g'rang; pomidorni qirg'ichdan o'tkazing.",
      "5|Yog'da piyoz, sabzi va sarimsoqni qovuring.",
      "8|Qiymani qo'shib, uvoqlab qovuring.",
      "20|Pomidor, tomat, tuz va murch qo'shib, past olovda 20 daqiqa qaynating.",
      "10|Spagettini tuzli suvda pishiring.",
      "Spagetti ustiga sous qo'yib, pishloq va rayhon sepib torting.",
    ],
  },
  "Pyure va sosiska": {
    i: ["Kartoshka|1000|g", "Sut|200|ml", "Sariyog'|50|g", "Sosiska|8|dona", TUZ, KOKAT],
    q: [
      "20|Kartoshkani tozalab, tuzli suvda yumshaguncha qaynating.",
      "5|Sosiskalarni qaynoq suvda 5 daqiqa qaynating yoki qovuring.",
      "Kartoshkaning suvini to'kib, iliq sut va sariyog' bilan ezing.",
      "Pyure va sosiskani ko'kat bilan torting.",
    ],
  },
  "Qovurilgan kartoshka": {
    i: ["Kartoshka|1000|g", "Piyoz|1|dona", "O'simlik yog'i|100|ml", "Sarimsoq|2|tish", TUZ, KOKAT],
    q: [
      "Kartoshkani somoncha qilib to'g'rang, yuvib, sochiqda quriting.",
      "3|Keng tovada yog'ni yaxshi qizdiring.",
      "10|Kartoshkani yoyib, aralashtirmasdan pastki qismi qizarguncha qovuring.",
      "10|Ag'darib, halqa piyozni qo'shib, pishguncha qovuring.",
      "Oxirida tuz, sarimsoq va ko'kat qo'shing.",
    ],
  },
  "Kartoshkali zapekanka": {
    i: ["Kartoshka|1000|g", "Mol qiymasi|400|g", "Piyoz|1|dona", "Tuxum|2|dona", "Sut|150|ml", "Sariyog'|30|g", "Pishloq|100|g", "O'simlik yog'i|2|osh qoshiq", TUZ, MURCH],
    q: [
      "20|Kartoshkani qaynatib, sut, sariyog' va 1 tuxum bilan pyure qiling.",
      "10|Piyoz va qiymani yog'da qovurib, tuz va murch seping.",
      "Qolipga yog' surtib, pyurening yarmini yoying.",
      "Ustiga qiymani, so'ng qolgan pyureni yoying.",
      "Ustiga ikkinchi tuxumni surtib, pishloq seping.",
      "25|190°C pechda 25 daqiqa, usti qizarguncha pishiring.",
    ],
  },
  Draniki: {
    i: ["Kartoshka|800|g", "Piyoz|1|dona", "Tuxum|1|dona", "Un|3|osh qoshiq", "O'simlik yog'i|80|ml", TUZ, MURCH, "Smetana|4|osh qoshiq"],
    q: [
      "Kartoshka va piyozni mayda qirg'ichdan o'tkazib, ortiqcha suvini siqing.",
      "Tuxum, un, tuz va murchni qo'shib aralashtiring.",
      "8|Qizigan yog'ga qoshiqda yupqa qilib soling, har tomonini 3–4 daqiqadan qovuring.",
      "Qog'oz sochiqda yog'ini oldirib, smetana bilan torting.",
    ],
  },
  "Qovurilgan baliq": {
    i: ["Baliq (laqqa yoki sazan)|1000|g", "Un|4|osh qoshiq", "O'simlik yog'i|100|ml", "Sarimsoq|2|tish", "Limon|1|dona", TUZ, MURCH],
    q: [
      "Baliqni tozalab, 3 sm bo'laklarga bo'ling.",
      "15|Tuz, murch va ezilgan sarimsoq bilan 15 daqiqa qoldiring.",
      "Har bo'lakni unga belang.",
      "10|Qizigan yog'da har tomonini 4–5 daqiqadan qovuring.",
      "Limon bo'lakchalari bilan torting.",
    ],
  },
  "Pechda baliq": {
    i: ["Baliq|1000|g", "Kartoshka|800|g", "Piyoz|1|dona", "Limon|1|dona", "Smetana (yoki mayonez)|3|osh qoshiq", "O'simlik yog'i|3|osh qoshiq", TUZ, MURCH, KOKAT],
    q: [
      "Baliqni tozalab, tuz, murch va limon sharbati bilan ishqalang.",
      "Kartoshkani yupqa halqa qilib, yog' va tuz bilan aralashtiring.",
      "Qolipga kartoshka va piyozni yoyib, ustiga baliqni qo'ying va smetana surting.",
      "40|Folga bilan yopib 200°C pechda 30 daqiqa, keyin folgasiz 10 daqiqa pishiring.",
      "Ko'kat sepib torting.",
    ],
  },
  "Karam dimlama": {
    i: ["Karam|1000|g", "Mol go'shti|400|g", "Sabzi|1|dona", "Piyoz|1|dona", "Pomidor|2|dona", "O'simlik yog'i|4|osh qoshiq", "Suv|150|ml", DAFNA, TUZ, MURCH],
    q: [
      "Go'shtni mayda bo'laklarga, karamni ingichka, sabzi va piyozni to'g'rang.",
      "10|Go'shtni yog'da qovuring.",
      "5|Piyoz, sabzi va pomidorni qo'shing.",
      "Karamni solib, tuz, murch, dafna va suv qo'shing.",
      "35|Qopqog'ini yopib, past olovda karam yumshaguncha, aralashtirib dimlang.",
    ],
  },
  "Sabzavotli ragu": {
    i: ["Kartoshka|4|dona", "Baqlajon|2|dona", "Bulg'or qalampiri|2|dona", "Sabzi|1|dona", "Piyoz|1|dona", "Pomidor|3|dona", "Sarimsoq|3|tish", "O'simlik yog'i|5|osh qoshiq", TUZ, MURCH, KOKAT],
    q: [
      "Barcha sabzavotlarni 2 sm kubik qilib to'g'rang.",
      "5|Qozonda piyoz va sabzini qovuring.",
      "10|Baqlajon va qalampirni qo'shib qovuring.",
      "25|Kartoshka, pomidor va tuz qo'shib, qopqoq ostida past olovda 25 daqiqa dimlang.",
      "Sarimsoq va ko'kat qo'shib torting.",
    ],
  },
  "Baqlajon qovurma": {
    i: ["Baqlajon|3|dona", "Pomidor|3|dona", "Bulg'or qalampiri|2|dona", "Piyoz|1|dona", "Sarimsoq|3|tish", "O'simlik yog'i|80|ml", TUZ, MURCH, KOKAT],
    q: [
      "15|Baqlajonni kubik qilib, tuz sepib 15 daqiqa qoldiring, so'ng yuvib siqing (achchig'i ketadi).",
      "10|Yog'da baqlajonni qizarguncha qovuring.",
      "5|Piyoz va qalampirni qo'shib qovuring.",
      "10|Pomidorni qo'shib, 10 daqiqa dimlang.",
      "Sarimsoq, tuz va ko'kat qo'shib torting.",
    ],
  },
  Lobio: {
    i: ["Qizil loviya|400|g", "Piyoz|2|dona", "Pomidor|2|dona", "Sarimsoq|3|tish", "Yong'oq|50|g", "O'simlik yog'i|3|osh qoshiq", "Xmeli-suneli|1|choy qoshiq", "Kashnich|1|bog'", TUZ, MURCH],
    q: [
      "Loviyani kechasi bilan suvda ivitib qo'ying.",
      "60|Yangi suvda yumshaguncha 1 soat qaynating (tuzni oxirida qo'shing).",
      "5|Yog'da piyozni qovurib, pomidorni qo'shing.",
      "Loviyaning bir qismini ezib, qovurma bilan aralashtiring.",
      "10|Maydalangan yong'oq, sarimsoq, ziravor va tuz qo'shib, 10 daqiqa past olovda pishiring.",
      "Kashnich sepib, issiq yoki sovuq holda torting.",
    ],
  },
  "Sutli guruch bo'tqa": {
    i: ["Guruch (dumaloq)|150|g", "Sut|800|ml", "Suv|200|ml", "Shakar|2|osh qoshiq", "Sariyog'|30|g", "Tuz|1|chimdim"],
    q: [
      "Guruchni yuving.",
      "10|Guruchni suvda, suvi singguncha qaynating.",
      "20|Sutni quyib, shakar va tuz qo'shib, tez-tez aralashtirib past olovda 20 daqiqa pishiring.",
      "5|Sariyog' qo'shib, 5 daqiqa dam bering.",
    ],
  },
  "Sutli grechka": {
    i: ["Grechka|200|g", "Suv|400|ml", "Sut|500|ml", "Shakar|1|osh qoshiq", "Sariyog'|20|g", "Tuz|1|chimdim"],
    q: [
      "Grechkani saralab yuving.",
      "15|Tuzli suvda grechkani suvi singguncha pishiring.",
      "Sutni alohida qaynay boshlaguncha isiting.",
      "5|Issiq sut, shakar va sariyog'ni grechkaga qo'shib, past olovda 5 daqiqa isiting.",
      "Kosaga solib, xohlasangiz asal yoki mayiz bilan torting.",
    ],
  },
  "Tvorogli zapekanka": {
    i: ["Tvorog|500|g", "Tuxum|2|dona", "Shakar|4|osh qoshiq", "Manniy yormasi|3|osh qoshiq", "Sut|100|ml", "Sariyog'|20|g", "Vanilin|1|chimdim"],
    q: [
      "15|Manniy yormasini sutga solib, 15 daqiqa bo'ktiring.",
      "Tvorogni tuxum va shakar bilan silliq bo'lguncha ezing.",
      "Manniy va vanilinni qo'shib aralashtiring.",
      "Qolipga sariyog' surtib, massani tekis yoying.",
      "35|180°C pechda 35 daqiqa, usti qizarguncha pishiring.",
      "Smetana yoki murabbo bilan torting.",
    ],
  },
  "Tuxum qovurma": {
    i: ["Tuxum|8|dona", "Sariyog'|30|g", TUZ, MURCH, KOKAT],
    q: [
      "Tovada sariyog'ni eriting.",
      "Tuxumlarni sarig'ini buzmay chaqing.",
      "4|O'rta olovda oqi pishguncha 3–4 daqiqa qovuring.",
      "Tuz, murch va ko'kat sepib torting.",
    ],
  },
  Omlet: {
    i: ["Tuxum|6|dona", "Sut|150|ml", "Sariyog'|20|g", TUZ, KOKAT],
    q: [
      "Tuxumni sut va tuz bilan sanchqida yaxshilab ko'pirting.",
      "Tovada sariyog'ni eriting.",
      "6|Aralashmani quyib, qopqog'ini yopib, past olovda 5–6 daqiqa pishiring.",
      "Ko'kat bilan torting.",
    ],
  },
  "Pomidorli tuxum": {
    i: ["Tuxum|6|dona", "Pomidor|3|dona", "Piyoz|1|dona", "O'simlik yog'i|2|osh qoshiq", TUZ, MURCH, KOKAT],
    q: [
      "Piyozni mayda, pomidorni kubik qilib to'g'rang.",
      "3|Yog'da piyozni qovuring.",
      "4|Pomidorni qo'shib, suvi chiqguncha qovuring.",
      "3|Tuxumlarni chaqib, aralashtirib yoki butunligicha pishiring.",
      "Tuz, murch va ko'kat seping.",
    ],
  },
  "Kolbasali tuxum": {
    i: ["Tuxum|6|dona", "Kolbasa|200|g", "Sariyog'|20|g", TUZ, KOKAT],
    q: [
      "Kolbasani halqa yoki kubik qilib to'g'rang.",
      "3|Sariyog'da kolbasani ozgina qizarguncha qovuring.",
      "4|Tuxumlarni chaqib, oqi pishguncha qovuring.",
      "Tuz va ko'kat sepib torting.",
    ],
  },
  Shakshuka: {
    i: ["Tuxum|6|dona", "Pomidor|5|dona", "Bulg'or qalampiri|2|dona", "Piyoz|1|dona", "Sarimsoq|2|tish", "Zira|0.5|choy qoshiq", "Paprika|1|choy qoshiq", "O'simlik yog'i|3|osh qoshiq", TUZ, KOKAT],
    q: [
      "Piyoz va qalampirni somoncha, pomidorni kubik qiling.",
      "5|Yog'da piyoz va qalampirni yumshaguncha qovuring.",
      "8|Pomidor, sarimsoq, zira, paprika va tuz qo'shib, sous quyuqlashguncha pishiring.",
      "Sousda chuqurchalar qilib, tuxumlarni chaqing.",
      "6|Qopqog'ini yopib, oqi pishguncha 5–6 daqiqa pishiring.",
      "Ko'kat sepib, non bilan torting.",
    ],
  },
  "Qaynatilgan tuxum": {
    i: ["Tuxum|8|dona", "Suv|1000|ml", "Tuz|1|chimdim"],
    q: [
      "Tuxumlarni sovuq suvga solib, bir chimdim tuz qo'shing.",
      "Qaynay boshlagach olovni o'rtachaga tushiring.",
      "8|Yumshoq uchun 5, qattiq uchun 8–9 daqiqa qaynating.",
      "Sovuq suvga solib sovuting va po'stini arching.",
    ],
  },
  "Grenka (tuxumli non)": {
    i: ["Oq non|8|bo'lak", "Tuxum|3|dona", "Sut|150|ml", "Sariyog'|30|g", "Tuz|1|chimdim"],
    q: [
      "Tuxum, sut va bir chimdim tuzni ko'pirting.",
      "Non bo'laklarini aralashmaga ikki tomonidan botiring.",
      "6|Sariyog'da har tomonini 2–3 daqiqadan qizarguncha qovuring.",
      "Choy, murabbo yoki pishloq bilan torting.",
    ],
  },
};
