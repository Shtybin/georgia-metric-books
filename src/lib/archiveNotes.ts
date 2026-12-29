// Data-quality notes of the Armenian archive index come in Russian, as a few
// recurring sentences; this table shows them in the reader's language.
import type { Lang } from "@/lib/i18n";

const NOTES: Record<string, Record<Exclude<Lang, "ru">, string>> = {
  "В справочнике фонд 357 носит другое название.": { en: "Fond 357 has a different title in the directory.", ka: "ცნობარში ფონდს 357 სხვა სახელწოდება აქვს.", hy: "Տեղեկատուում 357 ֆոնդը կրում է այլ անվանում։" },
  "В таблицу отдельных дел не развёрнут.": { en: "Not expanded into a table of individual files.", ka: "ცალკეულ საქმეთა ცხრილად ჩაშლილი არ არის.", hy: "Առանձին գործերի աղյուսակում բացված չէ։" },
  "Год учтён один раз.": { en: "Year counted once.", ka: "წელი ერთხელ არის აღრიცხული.", hy: "Տարին հաշվառված է մեկ անգամ։" },
  "Для части дел микрофильм не определён.": { en: "Microfilm not identified for some files.", ka: "საქმეთა ნაწილისთვის მიკროფილმი განსაზღვრული არ არის.", hy: "Գործերի մի մասի համար միկրոֆիլմը որոշված չէ։" },
  "За пределами дат описи по «Великим описям».": { en: "Outside the inventory dates according to the \"Great Inventories\".", ka: "„დიდი ანაწერების“ მიხედვით ანაწერის თარიღებს მიღმაა.", hy: "Ցուցակի տարեթվերի սահմաններից դուրս՝ ըստ «Մեծ ցուցակների»։" },
  "Исправлена опечатка в названии уезда.": { en: "Fixed a typo in the uezd name.", ka: "მაზრის სახელწოდებაში გასწორდა კორექტურული შეცდომა.", hy: "Ուղղվել է գավառի անվանման վրիպակը։" },
  "Крайние даты книги.": { en: "Bounding dates of the register.", ka: "წიგნის კიდურა თარიღები.", hy: "Մատյանի ծայրային տարեթվերը։" },
  "Между периодами восстановлен разделитель.": { en: "Separator restored between periods.", ka: "პერიოდებს შორის აღდგენილია გამყოფი.", hy: "Ժամանակաշրջանների միջև վերականգնվել է բաժանիչը։" },
  "Непрерывность записей не проверена.": { en: "Continuity of records not verified.", ka: "ჩანაწერების უწყვეტობა შემოწმებული არ არის.", hy: "Գրառումների անընդհատությունը ստուգված չէ։" },
  "Номер или диапазон вызывает сомнение.": { en: "Number or range is doubtful.", ka: "ნომერი ან დიაპაზონი საეჭვოა.", hy: "Համարը կամ միջակայքը կասկած է հարուցում։" },
  "Остальные годы книги неизвестны.": { en: "Other years of the register are unknown.", ka: "წიგნის დანარჩენი წლები უცნობია.", hy: "Մատյանի մնացած տարիներն անհայտ են։" },
  "Периоды пересекаются.": { en: "Periods overlap.", ka: "პერიოდები იკვეთება.", hy: "Ժամանակաշրջանները հատվում են։" },
  "Проверить уезд для Цхинвали.": { en: "Verify uezd for Tskhinvali.", ka: "შესამოწმებელია მაზრა ცხინვალისთვის.", hy: "Ստուգել գավառը Ցխինվալիի համար։" },
  "Публикация подтверждает указанный год.": { en: "Publication confirms the specified year.", ka: "პუბლიკაცია ადასტურებს მითითებულ წელს.", hy: "Հրապարակումը հաստատում է նշված տարին։" },
  "Сверить с НАА.": { en: "Verify with NAA.", ka: "შესადარებელია სეა-სთან.", hy: "Համեմատել ՀԱԱ-ի հետ։" },
  "Современный номер фонда требует сверки с НАА.": { en: "Current fond number requires verification with NAA.", ka: "ფონდის თანამედროვე ნომერი საჭიროებს სეა-სთან შედარებას.", hy: "Ֆոնդի ժամանակակից համարը պահանջում է համեմատում ՀԱԱ-ի հետ։" },
  "Сомнительная дата исключена из расчёта.": { en: "Doubtful date excluded from calculation.", ka: "საეჭვო თარიღი გაანგარიშებიდან ამოღებულია.", hy: "Կասկածելի տարեթիվը բացառված է հաշվարկից։" },
  "Уточнить действующий шифр в НАА.": { en: "Clarify current reference in NAA.", ka: "დასაზუსტებელია მოქმედი შიფრი სეა-ში.", hy: "Ճշտել գործող ծածկագիրը ՀԱԱ-ում։" },
  "Широкий диапазон требует проверки.": { en: "Wide range requires verification.", ka: "ფართო დიაპაზონი საჭიროებს შემოწმებას.", hy: "Լայն միջակայքը պահանջում է ստուգում։" },
};

/** Translates each known sentence of a note; unknown sentences stay as written. */
export function localizeArchiveNote(text: string, lang: Lang): string {
  if (lang === "ru" || !text) return text;
  return text
    .split(/(?<=\.)\s+/)
    .map((s) => NOTES[s.trim()]?.[lang] ?? s)
    .join(" ");
}
