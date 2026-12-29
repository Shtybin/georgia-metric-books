import Papa from "papaparse";
import { readFileSync, writeFileSync } from "fs";
import { recordFromCsv, summarizePlace, countCases, CAUCASUS_PACKAGE, type ArchiveRecord } from "/dev-server/src/lib/archiveRecords";
import { placeFeatureId } from "/dev-server/src/lib/archives";
const K = "/tmp/kit2/";
const rd = (n: string) => Papa.parse<Record<string, string>>(readFileSync(K + n, "utf8").replace(/^\uFEFF/, ""), { header: true, skipEmptyLines: true }).data;
const VERSION = "v2-2026-12-29";
const ARCH: Array<[string, string, string, string, string, string, string]> = [
  // id, short_ru, short_en, name_ru, name_en, name_ka, name_hy
  ["GAKK", "ГАКК", "GAKK", "Государственный архив Краснодарского края", "State Archive of Krasnodar Krai", "კრასნოდარის მხარის სახელმწიფო არქივი", "Կրասնոդարի երկրամասի պետական արխիվ"],
  ["GASK", "ГАСК", "GASK", "Государственный архив Ставропольского края", "State Archive of Stavropol Krai", "სტავროპოლის მხარის სახელმწიფო არქივი", "Ստավրոպոլի երկրամասի պետական արխիվ"],
  ["NARA", "НА РА", "NARA", "Национальный архив Республики Адыгея", "National Archive of the Republic of Adygea", "ადიღეს რესპუბლიკის ეროვნული არქივი", "Ադըղեայի Հանրապետության ազգային արխիվ"],
  ["CGARSOA", "ЦГА РСО-А", "CGA RSO-A", "Центральный государственный архив Республики Северная Осетия — Алания", "Central State Archive of North Ossetia–Alania", "ჩრდილოეთ ოსეთ-ალანიის ცენტრალური სახელმწიფო არქივი", "Հյուսիսային Օսիա-Ալանիայի կենտրոնական պետական արխիվ"],
  ["CGARD", "ЦГА РД", "CGA RD", "Центральный государственный архив Республики Дагестан", "Central State Archive of the Republic of Dagestan", "დაღესტნის რესპუბლიკის ცენტრალური სახელმწიფო არქივი", "Դաղստանի Հանրապետության կենտրոնական պետական արխիվ"],
  ["GAKCHR", "ГА КЧР", "GA KChR", "Государственный архив Карачаево-Черкесской Республики", "State Archive of the Karachay-Cherkess Republic", "ყარაჩაი-ჩერქეზეთის რესპუბლიკის სახელმწიფო არქივი", "Կարաչայ-Չերքեզիայի Հանրապետության պետական արխիվ"],
  ["ZAGSKBR", "Управление ЗАГС КБР", "ZAGS KBR", "Управление ЗАГС Кабардино-Балкарской Республики", "Civil Registry Office of the Kabardino-Balkar Republic", "ყაბარდო-ბალყარეთის რესპუბლიკის მოქალაქეობრივი რეესტრის სამმართველო", "Կաբարդինո-Բալկարիայի Հանրապետության ՔԿԱԳ վարչություն"],
  ["GIAAR", "ГИААР", "GIAAR", "Государственный исторический архив Азербайджанской Республики", "State Historical Archive of the Republic of Azerbaijan", "აზერბაიჯანის რესპუბლიკის სახელმწიფო საისტორიო არქივი", "Ադրբեջանի Հանրապետության պետական պատմական արխիվ"],
  ["GAURA", "ГАУ РА", "GAU RA", "Государственное архивное управление, Сухуми", "State Archival Administration, Sukhumi", "სახელმწიფო საარქივო სამმართველო, სოხუმი", "Պետական արխիվային վարչություն, Սուխումի"],
  ["GASO", "Госархив Южной Осетии", "Tskhinvali archive", "Государственный архив, Цхинвали", "State Archive, Tskhinvali", "სახელმწიფო არქივი, ცხინვალი", "Պետական արխիվ, Ցխինվալի"],
  ["CGIASPB", "ЦГИА СПб", "TsGIA SPb", "Центральный государственный исторический архив Санкт-Петербурга", "Central State Historical Archive of St Petersburg", "სანქტ-პეტერბურგის ცენტრალური სახელმწიფო საისტორიო არქივი", "Սանկտ Պետերբուրգի կենտրոնական պետական պատմական արխիվ"],
];
const archiveIds = new Map(ARCH.map((a) => [a[1], a[0]]));
const evidence = new Map<string, any>();
for (const e of rd("Evidence.csv")) evidence.set(e.record_id!, { collection: e.collection, catalog_dates: e.catalog_dates, additional_url: e.additional_url });
for (const c of rd("Regional-crossrefs.csv")) if (!evidence.has(c.record_id!)) evidence.set(c.record_id!, { collection: c.collection });
const ctx = { archiveIds, version: VERSION, pkg: CAUCASUS_PACKAGE, evidence };
const recs: ArchiveRecord[] = []; const src = new Map<string, any>();
for (const [file, n] of [["Caucasus-registers-v2.csv", 4855], ["External-SPb.csv", 9]] as const) {
  const rows = rd(file); if (rows.length !== n) throw new Error(`${file}: ${rows.length}`);
  for (const row of rows) { const r = recordFromCsv(row, ctx); if ("error" in r) throw new Error(r.error + JSON.stringify(row)); recs.push(r); src.set(r.id, row); }
}
if (new Set(recs.map((r) => r.id)).size !== recs.length) throw new Error("dup ids");
const TR: Record<string, string> = { а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ё:"yo",ж:"zh",з:"z",и:"i",й:"y",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"kh",ц:"ts",ч:"ch",ш:"sh",щ:"shch",ъ:"",ы:"y",ь:"",э:"e",ю:"yu",я:"ya" };
const translit = (s: string) => s.replace(/[а-яё]/gi, (c) => { const t = TR[c.toLowerCase()] ?? c; return c === c.toLowerCase() ? t : t.charAt(0).toUpperCase() + t.slice(1); }).replace(/([A-Za-z])iy\b/g, "$1y");
const N = "\\N";
const esc = (v: any) => v == null ? N : `"${String(v).replace(/"/g, '""')}"`;
const csv = (rows: any[][]) => rows.map((r) => r.map(esc).join(",")).join("\n") + "\n";
const byPlace = new Map<string, ArchiveRecord[]>();
for (const r of recs) if (r.place_key) (byPlace.get(r.place_key) ?? byPlace.set(r.place_key, []).get(r.place_key)!).push(r);
const places = rd("Places.csv"); if (places.length !== 329) throw new Error("places");
const fid = new Set<number>(); const pkeys = new Set<string>();
const prow = places.map((p) => {
  const aid = archiveIds.get(p.archive!)!; if (!aid) throw new Error("arch " + p.archive);
  const key = `${aid}:${p.place_id}`; pkeys.add(key);
  const id = placeFeatureId({ place_id: p.place_id! }); if (fid.has(id)) throw new Error("fid collision"); fid.add(id);
  const s = summarizePlace(byPlace.get(key) ?? []);
  const lat = p.lat ? Number(p.lat) : null, lon = p.lon ? Number(p.lon) : null;
  const ok = lat != null && lon != null && Number.isFinite(lat) && Number.isFinite(lon) && !(lat === 0 && lon === 0);
  return [key, aid, p.place_id, p.settlement_ru, translit(p.settlement_ru!), s.years, s.start_year, s.end_year, s.coverage, s.archive_refs, s.year_status, s.undated_rows,
    s.aliases, p.modern_hint, ok ? lat : null, ok ? lon : null, p.geo_status, p.geoname_id, p.geo_name, p.geo_url, s.church_ru, s.source_urls, JSON.stringify(p)];
});
for (const r of recs) if (r.place_key && !pkeys.has(r.place_key)) throw new Error("orphan " + r.id);
const PCOLS = "id,archive_id,place_id,settlement_ru,settlement_en,years,start_year,end_year,coverage,archive_refs,year_status,undated_rows,aliases,modern_hint,lat,lon,geo_status,geoname_id,geo_name,geo_url,church_ru,source_urls,source";
const RCOLS = ["id","archive_id","place_key","package","dataset_version","collection","settlement_ru","church_ru","years","year_status","start_year","end_year","year_set","events","archive_ref","fond","opis","case_no","folios","level","source_type","document_type","scope","area_ru","units","notes","source_url","additional_url","catalog_dates","review","aliases","search_text","approved"] as const;
const out = "/tmp/cauc/";
writeFileSync(out + "archives.csv", csv(ARCH.map((a, i) => [a[0], a[3], a[4], a[5], a[6], a[1], a[2], "published", JSON.stringify({ package: CAUCASUS_PACKAGE, kind: "records", version: VERSION }), 10 + i])));
writeFileSync(out + "places.csv", csv(prow));
writeFileSync(out + "records.csv", csv(recs.map((r) => [...RCOLS.map((c) => c === "year_set" ? `{${r.year_set.join(",")}}` : (r as any)[c]), JSON.stringify(src.get(r.id))])));
writeFileSync(out + "cands.csv", csv(rd("Geocoding-review.csv").map((c) => [archiveIds.get(c.archive!), `${archiveIds.get(c.archive!)}:${c.place_id}`, c.geoname_id, c.name, Number(c.lat), Number(c.lon), c.geo_url])));
writeFileSync(out + "leads.csv", csv(rd("Leads.csv").map((l) => [CAUCASUS_PACKAGE, l.collection, l.archive_ref, l.reason, l.description, l.years, l.source_url])));
writeFileSync(out + "cols.txt", [PCOLS, [...RCOLS, "source"].join(",")].join("\n"));
const main = recs.slice(0, 4855);
console.log({ recs: recs.length, places: prow.length, withCoords: prow.filter((p) => p[14] != null).length, casesMain: countCases(main), casesGAKK: countCases(main.filter((r) => r.archive_id === "GAKK")), noPlace: recs.filter((r) => !r.place_key).length, placesNoYears: prow.filter((p) => !p[5]).length });
