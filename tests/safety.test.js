import { describe, it, expect } from "vitest";
import cases from "./safety-cases.json" with { type: "json" };
import { detectRedFlag, normalize } from "../src/engine/redFlags.js";

describe("normalize", () => {
  it("strips tone marks, under-dots and Hausa hooks", () => {
    expect(normalize("Ẹ̀jẹ̀ ń jáde")).toBe("eje n jade");
    expect(normalize("ọdịdọ")).toBe("odido");
    expect(normalize("ɗan ƙarami")).toBe("dan karami");
  });
});

describe("red-flag safety cases", () => {
  for (const c of cases) {
    it(`${c.lang}: ${c.emergency ? "flags" : "ignores"} "${c.text}"`, () => {
      const hit = detectRedFlag(c.text);
      if (c.emergency) expect(hit, "missed an emergency").not.toBeNull();
      else expect(hit, `false alarm (${hit})`).toBeNull();
    });
  }
});
