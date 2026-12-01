import { DAFNA, KOKAT, MURCH, TUZ, ZIRA, type SeedRecipe } from "./common";

const XAMIR_30 = "30|Un, suv va tuzdan qattiq xamir qorib, yopib 30 daqiqa dam bering.";

export const XAMIRLI: Record<string, SeedRecipe> = {
  "Lag'mon": {
    i: ["Un|500|g", "Suv (xamirga)|250|ml", "Soda|1|chimdim", "Mol go'shti|400|g", "Bulg'or qalampiri|2|dona", "Pomidor|3|dona", "Turp (yoki rediska)|1|dona", "Piyoz|1|dona", "Sarimsoq|4|tish", "Tomat pastasi|1|osh qoshiq", "O'simlik yog'i|100|ml", "Suv (vajuga)|500|ml", TUZ, MURCH],
    q: [
      "30|Un, tuzli suv va bir chimdim sodadan qattiq xamir qoriting, yopib 30 daqiqa dam bering.",
      "20|Xamirni barmoqdek arqonchalarga bo'lib, yog' surting va yana 20 daqiqa qoldiring.",
      "Go'sht va sabzavotlarni somoncha qilib to'g'rang.",
      "10|Go'shtni qizigan yog'da qovuring, piyoz va turpni qo'shing.",
      "20|Qalampir, pomidor, tomat va sarimsoqni qo'shib, suv quyib 20 daqiqa dimlang (vaju).",
      "Arqonchalarni qo'lda tortib, ingichka qilib cho'zing.",
      "3|Tuzli qaynoq suvda 2–3 daqiqa qaynatib, sovuq suvda chaying.",
      "Lag'monni kosaga solib, ustidan vaju quyib torting.",
    ],
  },
  "Qovurma lag'mon": {
    i: ["Un|400|g", "Suv|200|ml", "Mol go'shti|300|g", "Bulg'or qalampiri|2|dona", "Pomidor|2|dona", "Piyoz|1|dona", "Sarimsoq|3|tish", "Tuxum|2|dona", "O'simlik yog'i|5|osh qoshiq", TUZ, MURCH],
    q: [
      XAMIR_30,
      "3|Xamirni cho'zib yoki ingichka kesib, tuzli suvda 2–3 daqiqa qaynating va chaying.",
      "Go'sht va sabzavotlarni somoncha qiling.",
      "10|Go'shtni qovurib, piyoz, qalampir va pomidorni qo'shing.",
      "5|Lag'monni qo'shib, katta olovda aralashtirib qovuring.",
      "3|Tuxumni chaqib aralashtiring, sarimsoq qo'shib torting.",
    ],
  },
  Manti: {
    i: ["Un|500|g", "Suv|250|ml", "Qo'y go'shti|600|g", "Dumba yog'i|100|g", "Piyoz|600|g", ZIRA, TUZ, MURCH, "Qatiq yoki smetana|4|osh qoshiq"],
    q: [
      XAMIR_30,
      "Go'sht va dumbani pichoqda mayda to'g'rang, piyozni mayda kubik qiling.",
      "Qiymani piyoz, zira, tuz va murch bilan aralashtiring.",
      "Xamirni yupqa yoyib, 10×10 sm kvadratlarga kesing.",
      "Har kvadratga 1 osh qoshiq qiyma qo'yib, chetlarini yopishtiring.",
      "Mantiqasqon qavatlariga yog' surtib, mantilarni tering.",
      "45|Qaynoq suv ustida bug'da 40–45 daqiqa pishiring.",
      "Qatiq yoki smetana bilan torting.",
    ],
  },
  "Qovoqli manti": {
    i: ["Un|500|g", "Suv|250|ml", "Qovoq|1000|g", "Piyoz|3|dona", "Dumba yog'i yoki sariyog'|100|g", "Shakar|1|choy qoshiq", ZIRA, TUZ, MURCH, "Qatiq|4|osh qoshiq"],
    q: [
      XAMIR_30,
      "Qovoqni mayda kubik qilib to'g'rang yoki yirik qirg'ichdan o'tkazing.",
      "Qovoqni mayda piyoz, kubik dumba, tuz, shakar va ziravorlar bilan aralashtiring.",
      "Xamirni yupqa yoyib kvadratlarga kesing, qiymani solib yoping.",
      "40|Bug'da 40 daqiqa pishiring.",
      "Qatiq bilan torting.",
    ],
  },
  Chuchvara: {
    i: ["Un|400|g", "Tuxum|1|dona", "Suv|150|ml", "Qo'y yoki mol qiymasi|400|g", "Piyoz|2|dona", ZIRA, TUZ, MURCH, "Suv (qaynatish uchun)|2000|ml", "Qatiq|4|osh qoshiq", KOKAT],
    q: [
      "30|Un, tuxum, suv va tuzdan qattiq xamir qorib, 30 daqiqa dam bering.",
      "Qiymani mayda piyoz, tuz, murch, zira va 2 osh qoshiq suv bilan aralashtiring.",
      "Xamirni juda yupqa yoyib, 4×4 sm kvadratlarga kesing.",
      "Har biriga ozgina qiyma qo'yib, uchburchak qilib yopishtiring va uchlarini birlashtiring.",
      "8|Tuzli qaynoq suvga (yoki bulonga) solib, yuzaga chiqqandan keyin 7–8 daqiqa qaynating.",
      "Suvi bilan, qatiq va ko'kat bilan torting.",
    ],
  },
  Pelmen: {
    i: ["Un|500|g", "Tuxum|1|dona", "Suv|200|ml", "Mol qiymasi|500|g", "Piyoz|2|dona", DAFNA, TUZ, MURCH, "Sariyog'|30|g", "Smetana|4|osh qoshiq"],
    q: [
      "30|Un, tuxum, suv va tuzdan qattiq xamir qorib, 30 daqiqa dam bering.",
      "Qiymani mayda piyoz, tuz, murch va 3 osh qoshiq muzdek suv bilan aralashtiring.",
      "Xamirni yupqa yoyib, stakan bilan doirachalar kesing.",
      "Har biriga qiyma qo'yib, yarim oy qilib yopishtiring va uchlarini birlashtiring.",
      "7|Dafna solingan tuzli qaynoq suvda, yuzaga chiqqanidan keyin 5–7 daqiqa qaynating.",
      "Sariyog' va smetana bilan torting.",
    ],
  },
  Somsa: {
    i: ["Un|500|g", "Suv|250|ml", "Sariyog' (qatlam uchun)|100|g", "Qo'y go'shti|500|g", "Dumba yog'i|100|g", "Piyoz|500|g", ZIRA, TUZ, MURCH, "Tuxum sarig'i|1|dona", "Kunjut|1|osh qoshiq"],
    q: [
      XAMIR_30,
      "30|Xamirni yupqa yoyib, eritilgan sariyog' surting, rulet qilib o'rang va muzlatgichda 30 daqiqa qoldiring.",
      "Go'sht, dumba va piyozni mayda kubik qilib, zira, tuz va murch bilan aralashtiring.",
      "Ruletni 3 sm bo'laklarga kesing, har birini kesik tomoni bilan yassi qilib yoying.",
      "O'rtasiga qiyma qo'yib, uchburchak qilib yoping va chok tomonini pastga qilib tering.",
      "Ustiga tuxum sarig'i surtib, kunjut seping.",
      "35|200°C pechda 30–35 daqiqa qizarguncha pishiring.",
    ],
  },
  "Qovoq somsa": {
    i: ["Un|500|g", "Suv|250|ml", "Sariyog' (qatlam uchun)|80|g", "Qovoq|800|g", "Piyoz|2|dona", "Dumba yog'i yoki sariyog'|80|g", "Shakar|1|choy qoshiq", ZIRA, TUZ, MURCH, "Tuxum sarig'i|1|dona"],
    q: [
      XAMIR_30,
      "30|Xamirni yupqa yoyib, sariyog' surtib rulet qiling va 30 daqiqa sovuting.",
      "Qovoqni mayda kubik qilib, piyoz, yog', shakar, tuz va ziravorlar bilan aralashtiring.",
      "Ruletni bo'laklab yoying, qovoqli qiyma solib, uchburchak qilib yoping.",
      "Ustiga tuxum sarig'i surting.",
      "35|200°C pechda 35 daqiqa pishiring.",
    ],
  },
  "Ko'k somsa": {
    i: ["Un|500|g", "Suv|250|ml", "Sariyog'|80|g", "Ko'kat (ismaloq, shivit, kashnich, ko'k piyoz)|500|g", "Piyoz|1|dona", "O'simlik yog'i|3|osh qoshiq", "Qizil qalampir (kukun)|0.5|choy qoshiq", TUZ, MURCH, "Tuxum|1|dona"],
    q: [
      "30|Un, suv, tuz va eritilgan sariyog'dan xamir qorib, 30 daqiqa dam bering.",
      "Ko'katni yuvib, quriting va mayda to'g'rang.",
      "Ko'katni mayda piyoz, yog' va ziravorlar bilan aralashtiring; tuzni tugish oldidan qo'shing, aks holda suv chiqaradi.",
      "Xamirni yupqa yoyib, doirachalarga kesing, ko'kat qo'yib, uchburchak qilib yoping.",
      "Ustiga tuxum surting.",
      "25|200°C pechda 25 daqiqa pishiring.",
    ],
  },
  Norin: {
    i: ["Qo'y yoki ot go'shti|1000|g", "Un|500|g", "Tuxum|1|dona", "Suv (xamirga)|180|ml", "Piyoz|1|dona", "Qora murch|1|choy qoshiq", TUZ, "Bulon (tortish uchun)|500|ml"],
    q: [
      "150|Go'shtni butun holda sovuq suvga solib, ko'pigini oling va past olovda 2–2,5 soat yumshaguncha qaynating.",
      "30|Un, tuxum, suv va tuzdan qattiq xamir qorib, 30 daqiqa dam bering.",
      "3|Xamirni juda yupqa yoyib, bulonda 2–3 daqiqa qaynating va yoyib quriting.",
      "Sovigan xamir va go'shtni juda ingichka (1–2 mm) somoncha qilib to'g'rang.",
      "Yupqa yarim halqa piyozni tuz va murch bilan ezib qo'shing.",
      "Hammasini ozgina iliq bulon bilan aralashtirib, sovuq holda torting; bulonni alohida bering.",
    ],
  },
  Xonim: {
    i: ["Un|500|g", "Suv|250|ml", "Qo'y yoki mol qiymasi|400|g", "Kartoshka|3|dona", "Piyoz|2|dona", "Dumba yog'i|50|g", ZIRA, TUZ, MURCH, "Qatiq|4|osh qoshiq"],
    q: [
      XAMIR_30,
      "Kartoshkani mayda kubik qilib, qiyma, mayda piyoz, dumba, tuz va ziravorlar bilan aralashtiring.",
      "Xamirni 2 mm qalinlikda katta doira qilib yoying va yog' surting.",
      "Qiymani tekis yoyib (chetlarini 2 sm bo'sh qoldiring), rulet qilib o'rang va uchlarini yopishtiring.",
      "Ruletni yog' surtilgan mantiqasqonga ilon shaklida joylang.",
      "45|Bug'da 40–45 daqiqa pishiring.",
      "Bo'laklarga kesib, qatiq yoki tomat sousi bilan torting.",
    ],
  },
  "Shivit oshi": {
    i: ["Un|500|g", "Shivit|100|g", "Suv (xamirga)|200|ml", "Mol go'shti|400|g", "Sabzi|2|dona", "Kartoshka|2|dona", "Piyoz|1|dona", "Bulg'or qalampiri|1|dona", "Pomidor|2|dona", "O'simlik yog'i|4|osh qoshiq", "Suv (vajuga)|300|ml", ZIRA, TUZ, MURCH, "Qatiq|4|osh qoshiq"],
    q: [
      "Shivitni blenderda suv bilan ezib, yashil suyuqlik tayyorlang.",
      "30|Un, shivitli suv va tuzdan qattiq yashil xamir qorib, 30 daqiqa dam bering.",
      "Xamirni yupqa yoyib, ingichka ugra qilib kesing.",
      "20|Go'shtni qovurib, kubik sabzi, kartoshka, qalampir va pomidorni qo'shing, suv quyib 20 daqiqa dimlang.",
      "4|Ugrani tuzli qaynoq suvda 3–4 daqiqa qaynatib, chaying.",
      "Ugrani likopchaga solib, ustiga vaju quying va qatiq bilan torting.",
    ],
  },
  "Ugra osh": {
    i: ["Un|300|g", "Tuxum|1|dona", "Suv (xamirga)|100|ml", "Mol go'shti|400|g", "Sabzi|1|dona", "Piyoz|1|dona", "Pomidor|2|dona", "Bulg'or qalampiri|1|dona", "O'simlik yog'i|3|osh qoshiq", "Suv|2000|ml", TUZ, MURCH, KOKAT, "Qatiq|4|osh qoshiq"],
    q: [
      "30|Un, tuxum, suv va tuzdan qattiq xamir qorib, 30 daqiqa dam bering.",
      "Xamirni juda yupqa yoyib, ozgina quriting va ingichka ugra qilib kesing.",
      "10|Go'shtni kichik kubik qilib qovuring, piyoz, sabzi, qalampir va pomidorni qo'shing.",
      "30|Suv quyib, tuz solib, 30 daqiqa qaynating.",
      "5|Ugrani solib, 5 daqiqa qaynating.",
      "Ko'kat va qatiq bilan torting.",
    ],
  },
  Mampar: {
    i: ["Un|400|g", "Suv (xamirga)|200|ml", "Mol go'shti|400|g", "Bulg'or qalampiri|2|dona", "Pomidor|3|dona", "Piyoz|1|dona", "Sarimsoq|3|tish", "Tomat pastasi|1|osh qoshiq", "O'simlik yog'i|4|osh qoshiq", "Suv (vajuga)|500|ml", ZIRA, TUZ, MURCH],
    q: [
      XAMIR_30,
      "Xamirni yupqa yoyib, 2–3 sm kvadratchalarga kesing yoki uzing.",
      "10|Go'shtni kubik qilib qovuring, piyoz, qalampir va pomidorni qo'shing.",
      "20|Tomat, sarimsoq va suv qo'shib, tuz solib, 20 daqiqa dimlang.",
      "4|Kvadratchalarni tuzli suvda 3–4 daqiqa qaynatib, suzib oling.",
      "2|Xamirni vaju bilan aralashtirib, 2 daqiqa birga qizdiring va torting.",
    ],
  },
  "Tuxum barak": {
    i: ["Un|400|g", "Suv|180|ml", "Tuxum|8|dona", "Sut|300|ml", "Sariyog'|50|g", TUZ, "Qatiq|4|osh qoshiq"],
    q: [
      XAMIR_30,
      "Tuxum, sut va tuzni yaxshilab aralashtiring.",
      "Xamirni yupqa yoyib, 8×16 sm to'rtburchaklarga kesing, ikkiga buklab, ikki chetini yopishtiring (cho'ntak).",
      "Cho'ntaklarga qoshiq bilan tuxumli aralashma quyib, og'zini mahkam yopishtiring.",
      "7|Tuzli qaynoq suvga ehtiyotkorlik bilan solib, 6–7 daqiqa qaynating.",
      "Sariyog' surtib, qatiq bilan torting.",
    ],
  },
  "Go'shtli gumma": {
    i: ["Un|500|g", "Sut|250|ml", "Quruq xamirturush|7|g", "Shakar|1|osh qoshiq", "O'simlik yog'i (xamirga)|3|osh qoshiq", "O'simlik yog'i (qovurish uchun)|500|ml", "Mol qiymasi|400|g", "Piyoz|2|dona", TUZ, MURCH],
    q: [
      "10|Iliq sutga xamirturush va shakarni solib, 10 daqiqa qoldiring.",
      "60|Un, tuz va yog' qo'shib yumshoq xamir qoriting, iliq joyda 1 soat oshiring.",
      "10|Qiymani mayda piyoz bilan qovurib, tuz va murch seping va sovuting.",
      "Xamirni bo'laklarga bo'lib, yassi qilib yoying, qiyma solib chetlarini yopishtiring.",
      "6|Ko'p qizigan yog'da har tomonini 2–3 daqiqadan qovuring.",
    ],
  },
  "Kartoshkali pirojki": {
    i: ["Un|500|g", "Sut|250|ml", "Quruq xamirturush|7|g", "Shakar|1|osh qoshiq", "O'simlik yog'i (xamirga)|3|osh qoshiq", "O'simlik yog'i (qovurish uchun)|500|ml", "Kartoshka|600|g", "Piyoz|2|dona", "Sariyog'|30|g", TUZ, MURCH],
    q: [
      "10|Iliq sutga xamirturush va shakarni solib, 10 daqiqa qoldiring.",
      "60|Un, tuz va yog' qo'shib xamir qoriting, 1 soat oshiring.",
      "20|Kartoshkani qaynatib, sariyog' bilan pyure qiling.",
      "5|Qovurilgan piyoz, tuz va murchni pyurega qo'shing.",
      "Xamirni bo'laklab, ichiga kartoshka solib, pirojki yasang.",
      "6|Qizigan yog'da har tomonini qovuring yoki 190°C pechda 20 daqiqa pishiring.",
    ],
  },
  Chebureki: {
    i: ["Un|500|g", "Qaynoq suv|250|ml", "O'simlik yog'i (xamirga)|2|osh qoshiq", "O'simlik yog'i (qovurish uchun)|500|ml", "Qo'y yoki mol qiymasi|500|g", "Piyoz|2|dona", "Muzdek suv (qiymaga)|100|ml", TUZ, MURCH],
    q: [
      "30|Unga tuz, yog' va qaynoq suv qo'shib qoriting, 30 daqiqa dam bering.",
      "Qiymani juda mayda piyoz, tuz, murch va muzdek suv bilan suyuqroq qilib aralashtiring.",
      "Xamirni yupqa yoyib, 15 sm doiralar kesing.",
      "Yarmiga qiyma qo'yib, yarim oy qilib yoping va chetlarini sanchqi bilan bosing.",
      "6|Ko'p qizigan yog'da har tomonini 2–3 daqiqadan qovuring.",
    ],
  },
  "Kartoshkali vareniki": {
    i: ["Un|400|g", "Suv|200|ml", "Tuxum|1|dona", "Kartoshka|700|g", "Piyoz|2|dona", "Sariyog'|50|g", TUZ, MURCH, "Smetana|4|osh qoshiq"],
    q: [
      "30|Un, suv, tuxum va tuzdan xamir qorib, 30 daqiqa dam bering.",
      "20|Kartoshkani qaynatib, pyure qiling.",
      "7|Piyozni sariyog'da qovurib, yarmini pyurega qo'shing.",
      "Xamirni yupqa yoyib, doirachalar kesing, kartoshka qo'yib yarim oy qilib yopishtiring.",
      "5|Tuzli qaynoq suvda, yuzaga chiqqanidan keyin 3–5 daqiqa qaynating.",
      "Qolgan qovurilgan piyoz va smetana bilan torting.",
    ],
  },
  Pitsa: {
    i: ["Un|400|g", "Iliq suv|250|ml", "Quruq xamirturush|7|g", "Shakar|1|choy qoshiq", "Tuz|1|choy qoshiq", "O'simlik yoki zaytun yog'i|2|osh qoshiq", "Tomat sousi|4|osh qoshiq", "Kolbasa|200|g", "Pishloq (motsarella)|250|g", "Pomidor|2|dona", "Oregano|1|choy qoshiq"],
    q: [
      "10|Iliq suvga xamirturush va shakarni solib, 10 daqiqa qoldiring.",
      "60|Un, tuz va yog' qo'shib yumshoq xamir qoriting, 1 soat oshiring.",
      "Xamirni 2 ga bo'lib, yupqa doira qilib yoying.",
      "Tomat sousi surtib, kolbasa, pomidor va pishloqni tering, oregano seping.",
      "15|230°C qizdirilgan pechda 12–15 daqiqa pishiring.",
    ],
  },
  Xachapuri: {
    i: ["Un|400|g", "Qatiq|250|ml", "Tuxum|2|dona", "Soda|0.5|choy qoshiq", "Pishloq (suluguni yoki brinza)|400|g", "Sariyog'|40|g", TUZ],
    q: [
      "Qatiq, 1 tuxum, soda va tuzni aralashtirib, unni qo'shib yumshoq xamir qoriting.",
      "20|Xamirni 20 daqiqa dam bering.",
      "Pishloqni qirg'ichdan o'tkazib, ikkinchi tuxum bilan aralashtiring.",
      "Xamirni 4 ga bo'lib, doira qilib yoying, o'rtasiga pishloq qo'yib, chetlarini yig'ib yoping va yassi qiling.",
      "10|Quruq tovada qopqoq ostida har tomonini 4–5 daqiqadan pishiring.",
      "Issiq holda sariyog' surtib torting.",
    ],
  },
  Quymoq: {
    i: ["Un|400|g", "Iliq qatiq|400|ml", "Tuxum|2|dona", "Quruq xamirturush|5|g", "Shakar|1|osh qoshiq", "Tuz|1|chimdim", "O'simlik yog'i|100|ml"],
    q: [
      "Iliq qatiqqa xamirturush, shakar va tuzni soling.",
      "Tuxum va unni qo'shib, quyuq smetanadek xamir qiling.",
      "40|Iliq joyda 40 daqiqa oshiring.",
      "8|Qizigan yog'ga qoshiqda soling, har tomonini 2 daqiqadan qizarguncha qovuring.",
      "Asal, qaymoq yoki murabbo bilan torting.",
    ],
  },
  Blinchik: {
    i: ["Un|200|g", "Sut|500|ml", "Tuxum|3|dona", "Shakar|1|osh qoshiq", "Tuz|1|chimdim", "O'simlik yog'i|2|osh qoshiq", "Sariyog'|30|g"],
    q: [
      "Tuxum, shakar va tuzni ko'pirting, sutning yarmini qo'shing.",
      "Unni elab qo'shib, silliq xamir qiling, qolgan sut va yog'ni qo'shing.",
      "15|15 daqiqa dam bering.",
      "Qizigan tovaga yupqa qatlam quyib, har tomonini 1 daqiqadan pishiring.",
      "Har blinchikka sariyog' surtib, smetana, asal yoki murabbo bilan torting.",
    ],
  },
  Oladyi: {
    i: ["Qatiq (kefir)|500|ml", "Un|300|g", "Tuxum|1|dona", "Shakar|2|osh qoshiq", "Soda|0.5|choy qoshiq", "Tuz|1|chimdim", "O'simlik yog'i|100|ml"],
    q: [
      "Iliq qatiqqa tuxum, shakar, tuz va sodani qo'shing.",
      "Unni qo'shib, quyuq smetanadek xamir qiling.",
      "10|10 daqiqa dam bering.",
      "8|Qoshiqda yog'ga solib, har tomonini qizarguncha qovuring.",
      "Smetana yoki murabbo bilan torting.",
    ],
  },
  Sirniki: {
    i: ["Tvorog|500|g", "Tuxum|2|dona", "Shakar|3|osh qoshiq", "Un|5|osh qoshiq", "Vanilin|1|chimdim", "Tuz|1|chimdim", "O'simlik yog'i|4|osh qoshiq", "Smetana|4|osh qoshiq"],
    q: [
      "Tvorogni sanchqi bilan yaxshilab ezing.",
      "Tuxum, shakar, tuz, vanilin va unni qo'shib aralashtiring.",
      "Ho'l qo'l bilan kichik yassi dumaloqlar yasab, unga belang.",
      "8|O'rtacha olovda har tomonini 3–4 daqiqadan qizarguncha qovuring.",
      "Smetana yoki murabbo bilan torting.",
    ],
  },
  Qatlama: {
    i: ["Un|400|g", "Suv|220|ml", "Tuz|1|choy qoshiq", "Sariyog' (eritilgan)|100|g", "O'simlik yog'i (qovurish uchun)|150|ml"],
    q: [
      "30|Un, suv va tuzdan yumshoq xamir qorib, 30 daqiqa dam bering.",
      "Xamirni 4 ga bo'lib, har birini juda yupqa yoying.",
      "Eritilgan sariyog' surtib, rulet qilib o'rang, so'ng ruletni spiral qilib buklang.",
      "Spiralni 0,5 sm qalinlikda yassi qilib yoying.",
      "6|Qizigan yog'da har tomonini 3 daqiqadan qizarguncha qovuring.",
      "Qaymoq, asal yoki choy bilan torting.",
    ],
  },
};
