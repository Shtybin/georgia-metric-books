import { describe, expect, it } from "vitest";
import {
  compareCoverage, coverageOf, coversYear, foldName, intersectsRange, matchesPlace,
  parseArchivesParam, formatArchivesParam, parseCaseQuery, parseIntervals, placeToFeature,
  type ArchivePlace,
} from "./archives";

const base: ArchivePlace = {
  id: "NAA:NAA0415", archive_id: "NAA", place_id: "NAA0415", settlement_ru: "Джакир", settlement_en: "Jakir",
  uezd_ru: "Елисаветпольский", region_ru: "Елисаветпольская", years: "1841, 1843-1848, 1851-1869",
  missing_years: "1842, 1849-1850", start_year: 1841, end_year: 1869, coverage: 26, archive_refs: "", record_ids: "",
  year_status: "review", undated_rows: 0, aliases: "Джагир | Ջագիր | Dağ Cəyir", country_code: "AZ", modern_hint: "Azerbaijan",
  lat: 40.70292, lon: 45.92654, geo_status: "selected", geoname_id: "586806", geo_name: "Dzhagir", geo_url: "",
  geo_name_ka: "დაღ-ჯაირი", geo_name_hy: "Լեռնային Ջագիր", church_ru: "", review_ids: "", source_urls: "",
  verified_lat: null, verified_lon: null, coord_verified: false, manual_fields: [],
};

describe("year intervals", () => {
  const ivs = parseIntervals(base.years);
  it("keeps three independent intervals", () => {
    expect(ivs).toEqual([[1841, 1841], [1843, 1848], [1851, 1869]]);
  });
  it("NAA0415 has 26 documented years", () => expect(coverageOf(ivs)).toBe(26));
  it("excludes 1842, 1849, 1850 and includes 1845", () => {
    for (const y of [1842, 1849, 1850]) expect(coversYear(ivs, y)).toBe(false);
    expect(coversYear(ivs, 1845)).toBe(true);
  });
  it("range filter uses the real intersection", () => {
    expect(intersectsRange(ivs, 1849, 1850)).toBe(false);
    expect(intersectsRange(ivs, 1848, 1850)).toBe(true);
  });
  it("Garnaker has 20 years, overlaps are not double counted", () => {
    expect(coverageOf(parseIntervals("1841, 1843-1848, 1852-1854, 1856-1865"))).toBe(20);
    expect(coverageOf(parseIntervals("1850-1860, 1855-1865"))).toBe(16);
  });
  it("empty years stay empty, never a default year", () => {
    expect(parseIntervals("")).toEqual([]);
    const kars = placeToFeature({ ...base, id: "NAA:NAA0564", place_id: "NAA0564", years: "", start_year: null, end_year: null });
    expect(kars?.properties.bucket).toBe("undated");
    expect(kars?.properties.startYear).toBeNull();
  });
  it("compares two archives year by year", () => {
    const c = compareCoverage(parseIntervals("1841-1845"), parseIntervals("1844-1848, 1851"));
    expect(c).toMatchObject({ onlyA: 3, both: 2, onlyB: 4, neither: 2, total: 9 });
  });
});

describe("search", () => {
  it.each(["Джагир", "Джакир", "Ջագիր", "Dağ Cəyir", "Jakir", "Dzhagir", "dag ceyir", "NAA0415"])("%s finds NAA0415", (q) => {
    expect(matchesPlace(base, q)).toBe(true);
  });
  it("does not match an unrelated name", () => expect(matchesPlace(base, "Гарнакер")).toBe(false));
  it("folds hyphens and diacritics", () => expect(foldName("Dağ-Cəyir")).toBe("dag ceyir"));
  it("parses archival references", () => {
    expect(parseCaseQuery("Ф. 53")).toEqual({ fond: "53" });
    expect(parseCaseQuery("53/4")).toEqual({ fond: "53", opis: "4" });
    expect(parseCaseQuery("53/4/325")).toEqual({ fond: "53", opis: "4", caseNo: "325" });
    expect(parseCaseQuery("НАА 47 3")).toEqual({ fond: "47", opis: "3" });
    // References as the cards print them in the other interface languages.
    expect(parseCaseQuery("f. 801 op. 4 d. 1")).toEqual({ fond: "801", opis: "4", caseNo: "1" });
    expect(parseCaseQuery("ფ. 801 ან. 4 საქ. 1")).toEqual({ fond: "801", opis: "4", caseNo: "1" });
    expect(parseCaseQuery("Ֆ. 801 Ց. 4 Գ. 1")).toEqual({ fond: "801", opis: "4", caseNo: "1" });
    expect(parseCaseQuery("აბინსკაია")).toBeNull();
    expect(parseCaseQuery("1845")).toBeNull();
    expect(parseCaseQuery("Джагир")).toBeNull();
  });
});

describe("map feature", () => {
  it("never plots missing coordinates", () => {
    expect(placeToFeature({ ...base, lat: null, lon: null })).toBeNull();
    expect(placeToFeature({ ...base, lat: 0, lon: 0 })).toBeNull();
  });
  it("automatic coordinates are provisional until an admin verifies", () => {
    expect(placeToFeature(base)?.properties.provisional).toBe(true);
    expect(placeToFeature({ ...base, coord_verified: true })?.properties.provisional).toBe(false);
  });
});

describe("archive URL param", () => {
  const known = ["NAG", "NAA"];
  it("empty means all archives", () => expect([...parseArchivesParam(undefined, known)]).toEqual(known));
  it("round-trips a single archive", () => {
    const s = parseArchivesParam("naa", known);
    expect([...s]).toEqual(["NAA"]);
    expect(formatArchivesParam(s, known)).toBe("NAA");
    expect(formatArchivesParam(new Set(known), known)).toBeUndefined();
  });
});
