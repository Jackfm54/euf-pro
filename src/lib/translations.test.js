import { describe, expect, test } from "bun:test";
import { isLanguage, LANGUAGES, translate, translations } from "./translations";
import { english } from "./translations-en";

describe("requested language choices", () => {
  test("offers French", () => {
    expect(LANGUAGES.find((item) => item.value === "fr")?.label).toBe("Français");
    expect(isLanguage("fr")).toBe(true);
  });
  test("offers Spanish", () => {
    expect(LANGUAGES.find((item) => item.value === "es")?.label).toBe("Español");
    expect(isLanguage("es")).toBe(true);
  });
  test("offers Arabic", () => {
    expect(LANGUAGES.find((item) => item.value === "ar")?.label).toBe("العربية");
    expect(isLanguage("ar")).toBe(true);
  });
  test("offers English with every interface text translated", () => {
    expect(LANGUAGES.find((item) => item.value === "en")?.label).toBe("English");
    expect(isLanguage("en")).toBe(true);
    expect(translate("en", "Planes")).toBe("Plans");
    expect(translate("en", "{count} (1 / 30 palabras)", { count: 30 })).toBe("30 (1 / 30 words)");
    const missing = Object.keys(translations).filter((key) => !english[key]);
    expect(missing).toEqual([]);
  });
  test("rejects unsupported stored preferences", () => {
    expect(isLanguage("de")).toBe(false);
    expect(isLanguage(null)).toBe(false);
  });
  test("preserves uncatalogued French source material", () => {
    const source = "Extrait littéraire officiel non traduit.";
    expect(translate("ar", source)).toBe(source);
  });
  test("translates the maximum-errors rule in all three languages", () => {
    expect(translate("es", "{count} (1 / 30 palabras)", { count: 30 })).toBe("30 (1 / 30 palabras)");
    expect(translate("fr", "{count} (1 / 30 palabras)", { count: 30 })).toBe("30 (1 / 30 mots)");
    expect(translate("ar", "{count} (1 / 30 palabras)", { count: 30 })).toBe("30 (1 / 30 كلمة)");
  });
});