# Current tasks
- [x] Upgrade orchestration audit to Gemini 4 Argon and geolocation to Gemini 3.8 Flash.
- [x] Apply 125 AI findings, 331 card drafts, 161 district corrections, 320 missing-year suggestions.
- [x] Review remaining 151 card drafts and 85 district corrections against the National Archive catalog (Argon); apply confirmed, reject the rest.
- [x] Repair 11 published card corrections that lacked coordinates.
- [x] Godogani: fix Terjola card, add Martvili St. George point, resolve report.
- [x] Reject 2 missing-year suggestions contradicted by the archive.
- [x] Re-screen all points against OpenStreetMap, save the suspect list, deep-review with Argon, apply confident fixes.
- [x] Verify Godogani and a few corrected points on the public map.

# Second archive (National Archives of Armenia)
- [x] Load NAA data into the database (1,172 places, 2,260 registers, 18,950 case links) and publish it for all visitors.
- [x] Rename site: Caucasus Parish Registers (RU/EN/KA, HY title prepared).
- [x] Map: archive filter (URL `archives`), diamond markers, NAA card with fond/case reference, coverage bar, year filter, search by names and case references.
- [x] Unlocated NAA places in the "add coordinates" list.
- [x] Admin: archive tab (publication status, CSV re-import with preview, cross-archive matches, coordinate verification, export).
- [x] Tests for year intervals, counts and search.
- [ ] Owner: review 72 suggested Georgia–Armenia matches in Admin → Архивы (none confirmed yet, so the comparison timeline and the "multiple archives" filter are empty).
- [ ] Owner: confirm FEEFHS republication permission for the locality list (source page asks for written permission).
- [x] Armenian interface language (HY) across map, cards, Tbilisi map, guide, landing, region pages; names of places and churches from public/data/hy-names.json.
- [x] Undated Armenian places: own legend entry, near-black diamonds.
- [x] Armenian texts and guide proofread by a second model; a native reader's check is still welcome.
- [x] Tbilisi map base labels follow the interface language (districts and streets fall back to English/Georgian where the map supplier has no Armenian name).
- [x] Names with numerals and merged church lists now get Armenian forms; NAA references and notes shown in the reader's language.
- [x] Admin panel, sign-in and invitation pages in RU/EN/KA/HY with a language switch (data being moderated stays as stored).
- [ ] Later: region SEO pages and Tbilisi map still cover Georgia only; error messages coming from the server stay Russian.

# North Caucasus package (Caucasus-map-kit-v2)
- [x] Loaded 4,855 register descriptions + 9 St Petersburg rows, 329 places (188 with provisional points), 280 geocoding candidates, 50 leads; published for all visitors (owner's choice).
- [x] Map: 11 new archives as markers with a register card; catalogue page (/catalog) with search and filters; jump from catalogue to the map.
- [x] Admin → Архивы → «Кавказ: записи»: package switch, repeatable import with preview, leads, rows for manual check.
- [x] Names of new places in EN/KA/HY (machine-made).
- [x] Desktop: period legend stays below the zoom buttons.
- [ ] Owner: check the 2,393 rows marked for manual checking and confirm provisional coordinates (Admin → Архивы → Координаты и названия).
- [ ] Later: re-import of Places.csv through the admin panel (new places currently need a load by the agent).
- [x] Church names, notes, territories, place names and collections of the new records in EN/KA/HY (machine-made, stored in the database next to the records; newly imported texts stay Russian until translated).
- [x] Guide saving checked as administrator (create and update, editor stamped by the server); the Edit button now also shows for the editor role. Not run under a separate editor account.
- [x] All 188 new points checked against OpenStreetMap: none needed moving (report in Files: caucasus_coords_check_2026-12-29.csv).
- [ ] Offer: 32 of the 141 places without coordinates have a single same-named settlement in their archive's region and could be added as provisional points.
- [x] Catalogue search works in RU/EN/KA/HY (church, place, territory, collection) and reads case references in each language's notation; notes are searched too (words with й and Armenian և included).
- [x] Audit of the package: record data consistent (years, places, links, duplicates); translations checked automatically (numbers, links, scripts) and unified in style; 3 mixed-script Georgian strings, 1 untranslated word, 1 wrong English note and Russian acronyms fixed. Meaning of each translation was not proofread by a native reader.
- [x] Landing page, guide (RU/EN/KA/HY), site description, llms.txt and README now name every archive on the map; the landing list is read from the `archives` table.
