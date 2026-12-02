import { describe, it, expect } from "vitest";
import { STRINGS, UI_LANGS, t, ageLabel } from "../src/i18n/strings.js";
import { AGE_BANDS } from "../src/lib/syndromes.js";

const en = STRINGS.English;
const vars = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

describe("translations", () => {
  for (const lang of UI_LANGS.filter((l) => l !== "English")) {
    describe(lang, () => {
      it("has no keys that English lacks (catches typos)", () => {
        expect(Object.keys(STRINGS[lang]).filter((k) => !(k in en))).toEqual([]);
      });
      it("keeps the same {placeholders} as English", () => {
        for (const [k, v] of Object.entries(STRINGS[lang])) expect(vars(v), k).toBe(vars(en[k]));
      });
      it("covers every emergency-critical string (no silent English fallback)", () => {
        for (const k of ["tier.emergency", "tier.urgent", "sos.self", "sos.other", "sos.call", "sos.while", "res.call", "chat.errorSub", "chat.offlineSub", "wa.again", "wa.trouble"]) {
          expect(STRINGS[lang][k], `${lang} is missing ${k}`).toBeTruthy();
        }
      });
      it("always tells the reader to call 112 where it matters", () => {
        for (const k of ["sos.number", "chat.errorSub", "chat.offlineSub", "wa.again", "wa.trouble", "home.emergency", "chat.call", "res.call", "sos.call"]) {
          expect(STRINGS[lang][k] ?? en[k], `${lang} ${k}`).toContain("112");
        }
      });
      it("translates every age band, or keeps English numerals deliberately", () => {
        for (const a of AGE_BANDS) expect(ageLabel(lang, a).length).toBeGreaterThan(0);
      });
      it("has a WhatsApp menu line for each of the numbered replies", () => {
        expect(STRINGS[lang]["wa.who"]).toMatch(/1\..*2\..*3\./s);
      });
    });
  }
  it("falls back to English for a missing key and fills placeholders", () => {
    expect(t("Yoruba", "nonexistent.key")).toBe("nonexistent.key");
    expect(t("Hausa", "setup.step", { n: 2, total: 4 })).toContain("2");
  });
});
