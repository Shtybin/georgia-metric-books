// Language of the basemap labels (shared by the main map and the Tbilisi map).
import type { Map as MLMap } from "maplibre-gl";
import type { Lang } from "@/lib/i18n";

// Build the `text-field` expression used for every symbol layer on the
// basemap. Extracted so we can reuse the exact same expression both when
// rewriting labels on a live map (setLayoutProperty) and when patching the
// raw style JSON we prefetch before the map exists (see `loadPatchedStyle`).
// ka → name:ka, ru → name:ru, en → name:en, each with sensible fallbacks.
export function buildLabelExpr(lang: Lang): any {
  const matchesAnyName = (names: string[]): any => {
    const fields = ["name", "name:ru", "name:en", "name:ka", "name:latin", "name_en", "name_ru", "name_ka", "name_latin"];
    const literal: any = ["literal", names];
    return [
      "any",
      ...fields.map((field) => ["in", ["coalesce", ["get", field], ""], literal]),
    ];
  };

  // Primary localized label (with sensible fallbacks).
  const basePrimary: any = lang === "hy"
    ? ["coalesce", ["get", "name:hy"], ["get", "name_hy"], ["get", "name:en"], ["get", "name:latin"], ["get", "name_en"], ["get", "name"]]
    : lang === "ka"
    ? ["coalesce", ["get", "name:ka"], ["get", "name_ka"], ["get", "name:en"], ["get", "name:latin"], ["get", "name_en"], ["get", "name"]]
    : lang === "ru"
    ? ["coalesce", ["get", "name:ru"], ["get", "name_ru"], ["get", "name:en"], ["get", "name:latin"], ["get", "name_en"], ["get", "name"]]
    : ["coalesce", ["get", "name:en"], ["get", "name_en"], ["get", "name:latin"], ["get", "name_latin"], ["get", "name"]];

  // Manual overrides for ru/en (keep ka as-is). Matched by all common tile name fields.
  const isSukhumi = matchesAnyName(["სოხუმი", "Сухум", "Сухуми", "Sukhum", "Sukhumi"]);
  const isTskhinvali = matchesAnyName(["ცხინვალი", "Цхинвал", "Цхинвали", "Tskhinval", "Tskhinvali"]);
  const overrideRu = lang === "ru"
    ? [
        "case",
        isSukhumi, "Сухум-Кале",
        isTskhinvali, "Цхинвали",
        basePrimary,
      ]
    : null;
  const overrideEn = lang === "en"
    ? [
        "case",
        isSukhumi, "Sukhum-Kale",
        isTskhinvali, "Tskhinvali",
        basePrimary,
      ]
    : null;
  const overrideHy = lang === "hy"
    ? [
        "case",
        isSukhumi, "Սուխում-Կալե",
        isTskhinvali, "Ցխինվալի",
        basePrimary,
      ]
    : null;
  const primary: any = overrideRu ?? overrideEn ?? overrideHy ?? basePrimary;

  // For ru/en: append the Georgian name on a second line when it exists
  // and differs from the primary label. For ka: show only the Georgian name.
  const expr: any =
    lang === "ka"
      ? primary
      : [
          "case",
          [
            "all",
            ["has", "name:ka"],
            ["!=", ["get", "name:ka"], primary],
          ],
          [
            "format",
            primary,
            {},
            "\n",
            {},
            ["get", "name:ka"],
            { "font-scale": 0.8 },
          ],
          primary,
        ];

  // Basemap labels we never want to render: Abkhazia and South Ossetia
  // (region/country labels on the OpenMapTiles vector source). We match
  // by exact name across every localized field the tiles expose, then
  // rewrite the label to an empty string so MapLibre skips symbol layout
  // for that feature entirely.
  const BANNED_NAMES = [
    "Abkhazia",
    "Republic of Abkhazia",
    "Autonomous Republic of Abkhazia",
    "Abkhaz Autonomous Soviet Socialist Republic",
    "Аҧсны",
    "Аҧсны Аҳәынҭқарра",
    "Аҧсуа",
    "Абхазия",
    "Республика Абхазия",
    "აფხაზეთი",
    "South Ossetia",
    "Republic of South Ossetia",
    "South Ossetia – the State of Alania",
    "South Ossetia-Alania",
    "Южная Осетия",
    "Республика Южная Осетия",
    "Хуссар Ирыстон",
    "სამხრეთი ოსეთი",
    "სამხრეთ ოსეთი",
  ];

  // Case-insensitive "starts with Abkhazia / South Ossetia" catches all
  // remaining transliterations we haven't enumerated above.
  const startsWithBanned = (field: string): any => {
    const val: any = ["downcase", ["coalesce", ["get", field], ""]];
    return [
      "any",
      ["==", ["slice", val, 0, 8], "abkhazia"],
      ["==", ["slice", val, 0, 13], "south ossetia"],
    ];
  };

  const bannedLiteral: any = ["literal", BANNED_NAMES];
  const isBanned: any = [
    "any",
    ["in", ["coalesce", ["get", "name"], ""], bannedLiteral],
    ["in", ["coalesce", ["get", "name:en"], ""], bannedLiteral],
    ["in", ["coalesce", ["get", "name:ru"], ""], bannedLiteral],
    ["in", ["coalesce", ["get", "name:ka"], ""], bannedLiteral],
    ["in", ["coalesce", ["get", "name:latin"], ""], bannedLiteral],
    ["in", ["coalesce", ["get", "name_en"], ""], bannedLiteral],
    startsWithBanned("name:en"),
    startsWithBanned("name:latin"),
    startsWithBanned("name"),
  ];

  return ["case", isBanned, "", expr];
}

/** Ids of the basemap's own label layers; call before adding app layers. */
export function basemapLabelLayerIds(map: MLMap): string[] {
  const ids: string[] = [];
  for (const layer of map.getStyle().layers || []) {
    if (layer.type !== "symbol") continue;
    const layout: any = (layer as any).layout;
    if (layout && "text-field" in layout) ids.push(layer.id);
  }
  return ids;
}

// Rewrite `text-field` on the basemap label layers of a *live* map
// (every symbol layer unless `layerIds` narrows it).
export function applyBasemapLabels(map: MLMap, lang: Lang, layerIds?: string[]) {
  try {
    const labelExpr = buildLabelExpr(lang);
    for (const id of layerIds ?? basemapLabelLayerIds(map)) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "text-field", labelExpr);
    }
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn("[maplibre] label localization failed", e);
  }
}
