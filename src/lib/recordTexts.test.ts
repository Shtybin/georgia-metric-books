import { describe, expect, it } from "vitest";
import { trText, withRecordTexts, type TextDict } from "./recordTexts";

const dict: TextDict = new Map([
  ["church\u0001Покровской церкви станицы Абинской", "Church of the Intercession, stanitsa Abinskaya"],
  ["church\u0001Синагога", "Synagogue"],
  ["church\u0001Троицкая", "Trinity Church"],
  ["settlement\u0001Троицкая", "Troitskaya"],
  ["note\u0001На греческом языке.", "In Greek."],
]);

describe("record text translations", () => {
  it("returns the Russian original without a dictionary or a translation", () => {
    expect(trText(null, "church", "Синагога")).toBe("Синагога");
    expect(trText(dict, "note", "Неизвестное примечание.")).toBe("Неизвестное примечание.");
  });
  it("keeps kinds apart: the same Russian string is a church and a stanitsa", () => {
    expect(trText(dict, "church", "Троицкая")).toBe("Trinity Church");
    expect(trText(dict, "settlement", "Троицкая")).toBe("Troitskaya");
  });
  it("translates each church of a place summary and keeps the (+N) tail", () => {
    expect(trText(dict, "church", "Синагога; Покровской церкви станицы Абинской (+2)"))
      .toBe("Synagogue; Church of the Intercession, stanitsa Abinskaya (+2)");
    expect(trText(dict, "church", "Синагога; Неизвестная церковь")).toBe("Synagogue; Неизвестная церковь");
  });
  it("fills only the active language of a map feature", () => {
    const p = withRecordTexts({ church: { ru: "Синагога", en: "Синагога", ka: "Синагога" } }, dict, "en");
    expect(p.church).toEqual({ ru: "Синагога", en: "Synagogue", ka: "Синагога" });
  });
});
