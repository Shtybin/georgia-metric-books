import { describe, expect, it } from "vitest";
import {
  countCases, countsForCoverage, decodeEvents, isOfficialSource, planRecordImport, recordCoversRange, recordFromCsv,
  safeHttps, summarizePlace, yearKind, type ArchiveRecord, type CsvContext, searchWords } from "./archiveRecords";
import { placeCategories, placeFeatureId } from "./archives";

const ctx: CsvContext = { archiveIds: new Map([["ГАКК", "GAKK"], ["ГА КЧР", "GAKCHR"]]), version: "v2", pkg: "caucasus" };
const row = (over: Record<string, string> = {}) => ({
  archive: "ГАКК", settlement_ru: "Абинская", church_ru: "Николаевская церковь", years: "1873-1876", year_status: "case_dates",
  start_year: "1873", end_year: "1876", events: "РБС", archive_ref: "ГАКК. Ф. 801. Оп. 4. Д. 1", fond: "801", opis: "4", case_no: "1",
  folios: "", level: "case", source_type: "archive_pdf", document_type: "register", scope: "local", area_ru: "", units: "", notes: "",
  source_url: "https://example.org/a", record_id: "CR-1", place_id: "CP-1", review: "description_only", aliases: "", ...over,
});
const rec = (over: Record<string, string> = {}) => recordFromCsv(row(over), ctx) as ArchiveRecord;

describe("archive records: years", () => {
  it("keeps gaps between listed intervals", () => {
    const r = rec({ archive: "ГА КЧР", years: "1895-1900, 1903-1908", fond: "9", opis: "1", case_no: "25" });
    expect(r.year_set).not.toContain(1901);
    expect(r.year_set).not.toContain(1902);
    expect(recordCoversRange(r, 1901, 1902)).toBe(false);
    expect(recordCoversRange(r, 1900, 1901)).toBe(true);
  });
  it("never invents a year from start_year / end_year", () => {
    const r = rec({ years: "", year_status: "unknown", start_year: "1890", end_year: "1899" });
    expect(r.year_set).toEqual([]);
    expect(recordCoversRange(r, 1892, 1892)).toBe(false);
  });
  it("labels how far years can be trusted", () => {
    expect(yearKind("listed")).toBe("described");
    expect(yearKind("guide_years")).toBe("described");
    expect(yearKind("case_dates")).toBe("within");
    expect(yearKind("inventory_span")).toBe("within");
    for (const s of ["mixed", "partial", "uncertain", "unknown"]) expect(yearKind(s)).toBe("warn");
  });
  it("leaves conjectural and summary years out of a place's documented coverage", () => {
    for (const s of ["mixed", "partial", "uncertain", "unknown", "inventory_span"]) expect(countsForCoverage(s)).toBe(false);
    const s = summarizePlace([
      rec({ years: "1895-1900, 1903-1908" }),
      rec({ record_id: "CR-2", years: "1862-1913", year_status: "inventory_span" }),
      rec({ record_id: "CR-3", years: "1914, 1923, 1924", year_status: "uncertain" }),
    ]);
    expect(s.years).toBe("1895-1900, 1903-1908");
    expect(s.coverage).toBe(12);
  });
});

describe("archive records: events, cases, sources", () => {
  it("decodes the Cyrillic event letters", () => {
    expect(decodeEvents("РКБСПД")).toEqual(["birth", "baptism", "marriage", "death", "burial", "divorce"]);
    expect(decodeEvents("РБ")).toEqual(["birth", "marriage"]);
    expect(decodeEvents("")).toEqual([]);
  });
  it("counts distinct archive/fond/opis/case only where the case number is filled", () => {
    expect(countCases([
      rec(), rec({ record_id: "CR-2", church_ru: "другая часть" }), rec({ record_id: "CR-3", case_no: "" }),
      rec({ record_id: "CR-4", archive: "ГА КЧР" }), rec({ record_id: "CR-5", case_no: "001" }),
    ])).toBe(3);
  });
  it("keeps references as text", () => {
    expect(rec({ case_no: "0105", opis: "1-л" })).toMatchObject({ case_no: "0105", opis: "1-л" });
  });
  it("separates official descriptions from secondary references", () => {
    expect(isOfficialSource("catalog")).toBe(true);
    expect(isOfficialSource("archive_pdf")).toBe(true);
    for (const s of ["transcription", "index", "researcher", "report", "certificate_cited"]) expect(isOfficialSource(s)).toBe(false);
  });
  it("opens only valid https links", () => {
    expect(safeHttps("https://kubgosarhiv.ru/x.pdf")).toBe("https://kubgosarhiv.ru/x.pdf");
    for (const bad of ["http://a.ru", "javascript:alert(1)", "//a.ru", "https://", "текст", ""]) expect(safeHttps(bad)).toBeNull();
  });
});

describe("archive records: repeatable import", () => {
  const places = new Set(["GAKK:CP-1"]);
  it("adds everything on an empty base and nothing on a repeat", () => {
    const rows = [row(), row({ record_id: "CR-2", case_no: "2", place_id: "" })];
    const first = planRecordImport(rows, [], ctx, places);
    expect(first.fresh).toHaveLength(2);
    expect(first.fresh[1]!.place_key).toBeNull();
    const again = planRecordImport(rows, first.fresh, ctx, places);
    expect(again).toMatchObject({ unchanged: 2 });
    expect(again.fresh).toHaveLength(0);
    expect(again.changed).toHaveLength(0);
  });
  it("offers only the missing ids on a partly loaded base", () => {
    const stored = [rec()];
    const p = planRecordImport([row(), row({ record_id: "CR-9", case_no: "9" })], stored, ctx, places);
    expect(p.fresh.map((r) => r.id)).toEqual(["CR-9"]);
  });
  it("reports changes, unknown archives or places, and possible duplicates", () => {
    const p = planRecordImport([
      row({ events: "Р" }), row({ record_id: "CR-2", archive: "???" }), row({ record_id: "CR-3", place_id: "CP-404" }),
      row({ record_id: "CR-4" }), row({ record_id: "CR-4" }),
    ], [rec()], ctx, places);
    expect(p.changed.map((r) => r.id)).toEqual(["CR-1"]);
    expect(p.rejected).toHaveLength(3);
    expect(p.duplicates).toEqual([{ id: "CR-4", sameAs: "CR-1", archive_ref: "ГАКК. Ф. 801. Оп. 4. Д. 1" }]);
  });
});

describe("archive places of other archives", () => {
  it("gives opaque place ids their own stable marker ids", () => {
    const a = placeFeatureId({ place_id: "CP-df96588e8d89" });
    expect(a).toBe(placeFeatureId({ place_id: "CP-df96588e8d89" }));
    expect(a).not.toBe(placeFeatureId({ place_id: "CP-95fb9983b7c2" }));
    expect(a).toBeGreaterThanOrEqual(6_000_000);
    expect(placeFeatureId({ place_id: "NAA0005" })).toBe(5_300_005);
  });
  it("does not assign the Georgian Exarchate or the Armenian church by default", () => {
    expect(placeCategories({ archive_id: "GAKK", church_ru: "Николаевская церковь" })).toEqual(["orthodox_russian"]);
    expect(placeCategories({ archive_id: "NARA", church_ru: "" })).toEqual(["other"]);
    expect(placeCategories({ archive_id: "NAA", church_ru: "" })).toEqual(["armenian_apostolic"]);
  });
});

describe("catalogue query words", () => {
  it("keeps й and և for notes and translations, folds them for the Russian index", () => {
    expect(searchWords("Древнеармянский язык")).toEqual([["древнеармянскии", "древнеармянский"], ["язык", "язык"]]);
    expect(searchWords("Գևորգի")[0]![1]).toBe("գևորգի");
    expect(searchWords("St. Nicholas")).toEqual([["st", "st"], ["nicholas", "nicholas"]]);
    expect(searchWords("a,b(c)*")).toEqual([["abc", "abc"]]);
  });
});
