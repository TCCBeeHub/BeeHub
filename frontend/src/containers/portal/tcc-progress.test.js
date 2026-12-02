import { describe, expect, it } from "vitest";
import { calculateTccProgress } from "./tcc-progress";

describe("TCC completion progress", () => {
  it("counts text fields and only valid HTTP links", () => {
    expect(
      calculateTccProgress({
        tema: "BeeHub",
        descricao: "Projeto acadêmico",
        linkArtigo: "https://example.test/article",
        linkSlide: "not-a-url",
        linkSite: "",
      }),
    ).toEqual({
      completedFields: 3,
      totalFields: 5,
      percentage: 60,
    });
  });

  it("reports no completion for an empty draft", () => {
    expect(calculateTccProgress({}).percentage).toBe(0);
  });
});
