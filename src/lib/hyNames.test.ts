import { describe, expect, it } from "vitest";
import { hyOf, withHyNames, type HyDict } from "./hyNames";

const dict: HyDict = {
  settlement: { "Ахалцихе": "Ախալցխա", "Джакир": "Ջակիր" },
  church: { "Св. Георгия": "Սուրբ Գևորգ", "Св. Марины": "Սուրբ Մարինե" },
  region: { "Елисаветпольская": "Ելիզավետպոլի նահանգ" },
  uezd: { "Елисаветпольский": "Ելիզավետպոլի գավառ" },
};

describe("Armenian names", () => {
  it("translates a known name and leaves an unknown one empty", () => {
    expect(hyOf(dict, "settlement", "Ахалцихе")).toBe("Ախալցխա");
    expect(hyOf(dict, "settlement", "Неизвестное")).toBe("");
  });
  it("translates merged church lists only when every part is known", () => {
    expect(hyOf(dict, "church", "Св. Георгия | Св. Марины")).toBe("Սուրբ Գևորգ | Սուրբ Մարինե");
    expect(hyOf(dict, "church", "Св. Георгия | Св. Варвары")).toBe("");
  });
  it("keeps the numeral of same-named parishes and splits comma lists", () => {
    expect(hyOf(dict, "settlement", "Ахалцихе (II)")).toBe("Ախալցխա (II)");
    expect(hyOf(dict, "church", "Св. Георгия, Св. Марины")).toBe("Սուրբ Գևորգ, Սուրբ Մարինե");
  });
  it("prefers the Armenian-script alias of an archive place and its source region and uezd", () => {
    const props = withHyNames({
      place: { aliases: "Джагир | Ջագիր | Dağ Cəyir", region_ru: "Елисаветпольская", uezd_ru: "Елисаветпольский" },
      settlement: { ru: "Джакир", en: "Jakir" },
      region: { ru: "Елисаветпольская губерния", en: "Elisabethpol Governorate" },
      uezd: { ru: "Елисаветпольский уезд", en: "Елисаветпольский уезд" },
    }, dict);
    expect(props.settlement).toMatchObject({ hy: "Ջագիր" });
    expect(props.region).toMatchObject({ hy: "Ելիզավետպոլի նահանգ" });
    expect(props.uezd).toMatchObject({ hy: "Ելիզավետպոլի գավառ" });
  });
});
