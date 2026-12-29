import { describe, expect, it } from "vitest";
import { tr } from "./adminI18n";
import { localizeArchiveRef } from "./archives";
import { localizeArchiveNote } from "./archiveNotes";

describe("admin texts", () => {
  it("fills placeholders and falls back to the Russian text without a dictionary", () => {
    expect(tr("Строка {0}: {1}", [3, "x"])).toBe("Строка 3: x");
    expect(tr("Сохранить")).toBe("Сохранить");
  });
});

describe("Armenian archive references and notes", () => {
  const naa = { id: "NAA", short_ru: "НАА", short_en: "NAA" };
  it("keeps the Russian reference as is and abbreviates it for other languages", () => {
    const ref = "НАА. Ф. 53. Оп. 4. Д. 0218, 0220";
    expect(localizeArchiveRef(ref, "ru", naa)).toBe(ref);
    expect(localizeArchiveRef(ref, "en", naa)).toBe("NAA. F. 53. Op. 4. D. 0218, 0220");
    expect(localizeArchiveRef(ref, "hy", naa)).toBe("ՀԱԱ. Ֆ. 53. Ց. 4. Գ. 0218, 0220");
  });
  it("translates known note sentences and leaves unknown ones untouched", () => {
    expect(localizeArchiveNote("Год учтён один раз. Что-то новое.", "en")).toBe("Year counted once. Что-то новое.");
    expect(localizeArchiveNote("Год учтён один раз.", "ru")).toBe("Год учтён один раз.");
  });
});
