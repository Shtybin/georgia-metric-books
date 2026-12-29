// Localization for Tbilisi church addresses and districts.
// The source dataset stores both fields in English only; this module provides
// ru / ka renderings.
import type { Lang } from "./i18n";

// Full-string district map (14 unique values).
const DISTRICTS: Record<string, { ru: string; ka: string; hy: string }> = {
  Chughureti: { ru: "Чугурети", ka: "ჩუღურეთი", hy: "Չուղուրեթի" },
  Didube: { ru: "Дидубе", ka: "დიდუბე", hy: "Դիդուբե" },
  "Didube/Chughureti": { ru: "Дидубе/Чугурети", ka: "დიდუბე/ჩუღურეთი", hy: "Դիդուբե/Չուղուրեթի" },
  Gldani: { ru: "Глдани", ka: "გლდანი", hy: "Գլդանի" },
  Isani: { ru: "Исани", ka: "ისანი", hy: "Իսանի" },
  Kakheti: { ru: "Кахетия", ka: "კახეთი", hy: "Կախեթ" },
  Krtsanisi: { ru: "Крцаниси", ka: "კრწანისი", hy: "Կրծանիսի" },
  "Kvemo Kartli": { ru: "Квемо-Картли", ka: "ქვემო ქართლი", hy: "Քվեմո Քարթլի" },
  Mtatsminda: { ru: "Мтацминда", ka: "მთაწმინდა", hy: "Մթածմինդա" },
  Nadzaladevi: { ru: "Надзаладеви", ka: "ნაძალადევი", hy: "Նաձալադևի" },
  Saburtalo: { ru: "Сабуртало", ka: "საბურთალო", hy: "Սաբուրթալո" },
  Samgori: { ru: "Самгори", ka: "სამგორი", hy: "Սամգորի" },
  Tbilisi: { ru: "Тбилиси", ka: "თბილისი", hy: "Թբիլիսի" },
  Vake: { ru: "Ваке", ka: "ვაკე", hy: "Վակե" },
};

// Place / street name tokens (without house numbers). We translate the prefix
// before the comma; the numeric suffix (", 18", ", 41") is appended as-is.
const PLACES: Record<string, { ru: string; ka: string; hy: string }> = {
  "Aghmashenebeli Ave": { ru: "пр. Агмашенебели", ka: "აღმაშენებლის გამზ.", hy: "Աղմաշենեբելիի պող." },
  "Armazi St": { ru: "ул. Армази", ka: "არმაზის ქ.", hy: "Արմազիի փ." },
  "Atoneli St": { ru: "ул. Атонели", ka: "ათონელის ქ.", hy: "Աթոնելիի փ." },
  "Atoneli St area": { ru: "район ул. Атонели", ka: "ათონელის ქ. მიდამო", hy: "Աթոնելիի փ. շրջակայք" },
  Avlabari: { ru: "Авлабари", ka: "ავლაბარი", hy: "Հավլաբար" },
  "Beglar Akhospireli St": { ru: "ул. Беглара Ахоспирели", ka: "ბეგლარ ახოსპირელის ქ.", hy: "Բեգլար Ախոսպիրելիի փ." },
  "Betlemi Rise": { ru: "Бетлемский подъём", ka: "ბეთლემის აღმართი", hy: "Բեթղեհեմի զառիվեր" },
  Chughureti: { ru: "Чугурети", ka: "ჩუღურეთი", hy: "Չուղուրեթի" },
  "Chughureti/Kukia": { ru: "Чугурети/Кукия", ka: "ჩუღურეთი/კუკია", hy: "Չուղուրեթի/Կուկիա" },
  "Dedoplistskaro (Tsarskiye Kolodtsy)": {
    ru: "Дедоплисцкаро (Царские Колодцы)",
    ka: "დედოფლისწყარო (ცარსკიე კოლოდცი)",
    hy: "Դեդոփլիսծղարո (Ցարսկիե Կոլոդցի)",
  },
  "Didi Lilo": { ru: "Диди-Лило", ka: "დიდი ლილო", hy: "Դիդի Լիլո" },
  Dighomi: { ru: "Дигоми", ka: "დიღომი", hy: "Դիղոմի" },
  "Gelati St": { ru: "ул. Гелати", ka: "გელათის ქ.", hy: "Գելաթիի փ." },
  "Gia Abesadze St": { ru: "ул. Гии Абесадзе", ka: "გია აბესაძის ქ.", hy: "Գիա Աբեսաձեի փ." },
  Gldani: { ru: "Глдани", ka: "გლდანი", hy: "Գլդանի" },
  "Gomi St": { ru: "ул. Гоми", ka: "გომის ქ.", hy: "Գոմիի փ." },
  "Harpukhi/Gorgasali": { ru: "Харпухи/Горгасали", ka: "ხარფუხი/გორგასალი", hy: "Խարփուխ/Գորգասալի" },
  "Ioane Shavteli St": { ru: "ул. Иоане Шавтели", ka: "იოანე შავთელის ქ.", hy: "Իոանե Շավթելիի փ." },
  "Javakhishvili St": { ru: "ул. Джавахишвили", ka: "ჯავახიშვილის ქ.", hy: "Ջավախիշվիլիի փ." },
  "Jerusalem St": { ru: "ул. Иерусалимская", ka: "იერუსალიმის ქ.", hy: "Երուսաղեմի փ." },
  "Ketevan Tsamebuli Ave": { ru: "пр. Кетеван Цамебули", ka: "ქეთევან წამებულის გამზ.", hy: "Քեթևան Ծամեբուլիի պող." },
  Kharpukhi: { ru: "Харпухи", ka: "ხარფუხი", hy: "Խարփուխ" },
  "Kote Abkhazi St": { ru: "ул. Коте Абхази", ka: "კოტე აფხაზის ქ.", hy: "Կոտե Աբխազիի փ." },
  Kukia: { ru: "Кукия", ka: "კუკია", hy: "Կուկիա" },
  "Kukia Cemetery": { ru: "Кукийское кладбище", ka: "კუკიის სასაფლაო", hy: "Կուկիայի գերեզմանատուն" },
  "Kvemo Avchala": { ru: "Квемо-Авчала", ka: "ქვემო ავჭალა", hy: "Քվեմո Ավճալա" },
  "Leselidze/Kote Abkhazi": { ru: "Леселидзе/Коте Абхази", ka: "ლესელიძე/კოტე აფხაზი", hy: "Լեսելիձե/Կոտե Աբխազի" },
  Manglisi: { ru: "Манглиси", ka: "მანგლისი", hy: "Մանգլիս" },
  "Marjanishvili St": { ru: "ул. Марджанишвили", ka: "მარჯანიშვილის ქ.", hy: "Մարջանիշվիլիի փ." },
  "Metekhi Rise": { ru: "Метехский подъём", ka: "მეტეხის აღმართი", hy: "Մետեխիի զառիվեր" },
  Mtatsminda: { ru: "Мтацминда", ka: "მთაწმინდა", hy: "Մթածմինդա" },
  "Mtatsminda Pantheon": { ru: "Пантеон на Мтацминде", ka: "მთაწმინდის პანთეონი", hy: "Մթածմինդայի պանթեոն" },
  Nadzaladevi: { ru: "Надзаладеви", ka: "ნაძალადევი", hy: "Նաձալադևի" },
  Navtlughi: { ru: "Навтлуги", ka: "ნავთლუღი", hy: "Նավթլուղ" },
  Ortachala: { ru: "Ортачала", ka: "ორთაჭალა", hy: "Օրթաճալա" },
  "Patara Lilo": { ru: "Патара-Лило", ka: "პატარა ლილო", hy: "Պատարա Լիլո" },
  "Pirosmani St area": { ru: "район ул. Пиросмани", ka: "ფიროსმანის ქ. მიდამო", hy: "Փիրոսմանիի փ. շրջակայք" },
  "Pushkin Square": { ru: "Пушкинская площадь", ka: "პუშკინის მოედანი", hy: "Պուշկինի հր." },
  "Pushkin St": { ru: "ул. Пушкина", ka: "პუშკინის ქ.", hy: "Պուշկինի փ." },
  "Pushkin St area": { ru: "район ул. Пушкина", ka: "პუშკინის ქ. მიდამო", hy: "Պուշկինի փ. շրջակայք" },
  "Railway Area": { ru: "Железнодорожный район", ka: "სარკინიგზო უბანი", hy: "Երկաթուղային թաղամաս" },
  "Railway Station Area": { ru: "район вокзала", ka: "სადგურის უბანი", hy: "Կայարանի թաղամաս" },
  "Rustaveli Ave": { ru: "пр. Руставели", ka: "რუსთაველის გამზ.", hy: "Ռուսթավելիի պող." },
  Saburtalo: { ru: "Сабуртало", ka: "საბურთალო", hy: "Սաբուրթալո" },
  "Samghebro St": { ru: "ул. Самгебро", ka: "სამღებროს ქ.", hy: "Սամղեբրոյի փ." },
  "Sioni St": { ru: "ул. Сиони", ka: "სიონის ქ.", hy: "Սիոնի փ." },
  Sololaki: { ru: "Сололаки", ka: "სოლოლაკი", hy: "Սոլոլակ" },
  "Sultanishan St": { ru: "ул. Султанишан", ka: "სულთანიშანის ქ.", hy: "Սուլթանիշանի փ." },
  Tbilisi: { ru: "Тбилиси", ka: "თბილისი", hy: "Թբիլիսի" },
  "Tbilisi (Red Barracks)": { ru: "Тбилиси (Красные казармы)", ka: "თბილისი (წითელი ყაზარმა)", hy: "Թբիլիսի (Կարմիր զորանոցներ)" },
  "Tbilisi/Bely Klyuch": { ru: "Тбилиси/Белый Ключ", ka: "თბილისი/თეთრიწყარო", hy: "Թբիլիսի/Բելի Կլյուչ" },
  "Tbilisi/Dedoplistskaro": { ru: "Тбилиси/Дедоплисцкаро", ka: "თბილისი/დედოფლისწყარო", hy: "Թբիլիսի/Դեդոփլիսծղարո" },
  "Tbilisi/Pyatigorsk": { ru: "Тбилиси/Пятигорск", ka: "თბილისი/პიატიგორსკი", hy: "Թբիլիսի/Պյատիգորսկ" },
  Telovani: { ru: "Теловани", ka: "თელოვანი", hy: "Թելովանի" },
  "Tetritskaro (Bely Klyuch)": { ru: "Тетрицкаро (Белый Ключ)", ka: "თეთრიწყარო (ბელი კლიუჩი)", hy: "Թեթրիծղարո (Բելի Կլյուչ)" },
  Tsavkisi: { ru: "Цавкиси", ka: "წავკისი", hy: "Ծավկիս" },
  "Tsereteli Ave": { ru: "пр. Церетели", ka: "წერეთლის გამზ.", hy: "Ծերեթելիի պող." },
  Tskneti: { ru: "Цхнети", ka: "წყნეთი", hy: "Ծղնեթ" },
  Vera: { ru: "Вера", ka: "ვერა", hy: "Վերա" },
  "Vera Cemetery": { ru: "Верийское кладбище", ka: "ვერის სასაფლაო", hy: "Վերայի գերեզմանատուն" },
  "Zaldastanishvili St": { ru: "ул. Залдастанишвили", ka: "ზალდასტანიშვილის ქ.", hy: "Զալդաստանիշվիլիի փ." },
  "Zemo Avchala": { ru: "Земо-Авчала", ka: "ზემო ავჭალა", hy: "Զեմո Ավճալա" },
};

export function localizeDistrict(value: string, lang: Lang): string {
  if (!value) return value;
  if (lang === "en") return value;
  const hit = DISTRICTS[value];
  return hit ? hit[lang] : value;
}

export function localizeAddress(value: string, lang: Lang): string {
  if (!value) return value;
  if (lang === "en") return value;
  // Split off optional ", <number>" suffix.
  const m = value.match(/^(.*?)(,\s*\d+[A-Za-zА-Яа-я]?)?$/);
  const head = (m?.[1] ?? value).trim();
  const tail = m?.[2] ?? "";
  const hit = PLACES[head];
  if (hit) return hit[lang] + tail;
  // Fallback: try full-string match (handles values without a comma split).
  const full = PLACES[value];
  if (full) return full[lang];
  return value;
}
